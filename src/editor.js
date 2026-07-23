// PhotoNotes — the live page editor: renders the composition DOM,
// and handles photo dragging/zooming and text editing in place.

import { state, currentPage, commit, snapshot } from './state.js';
import { templateById, fontPairById, pageFormatById } from '../templates/templates.js';
import { computeLayout, computeImagePlacement, frameForImage, DESIGN_WIDTH } from './layout.js';
import { noteType } from '../templates/templates.js';
import { noteTypeLabel, speakerLine } from './export.js';
import { db } from '../storage/db.js';

const stage = () => document.getElementById('stage');
const pageEl = () => document.getElementById('page-canvas');
const shellEl = () => document.getElementById('page-shell');

const objectURLs = new Map(); // blobId -> object URL

export async function imageURL(blobId) {
  if (!blobId) return null;
  if (!objectURLs.has(blobId)) {
    const blob = await db.getImage(blobId);
    if (!blob) return null;
    objectURLs.set(blobId, URL.createObjectURL(blob));
  }
  return objectURLs.get(blobId);
}

export function releaseImageURL(blobId) {
  if (objectURLs.has(blobId)) {
    URL.revokeObjectURL(objectURLs.get(blobId));
    objectURLs.delete(blobId);
  }
}

export function resolvePageStyle(page) {
  const tpl = templateById(page.templateId);
  return {
    bg: page.bg || tpl.bg,
    textColor: tpl.text,
    accent: tpl.accent,
    fontPair: fontPairById(page.fontPairId || tpl.font),
    padding: page.padding != null ? page.padding : tpl.padding,
    bold: !!tpl.bold,
  };
}

// ---------------- page sizing ----------------

export function pageDisplaySize() {
  const page = currentPage();
  const st = stage();
  if (!page || !st) return { w: 640, h: 480 };
  const f = pageFormatById(page.formatId);
  const aspect = f.w / f.h;
  const availW = st.clientWidth - 52;
  const availH = st.clientHeight - 52;
  let w, h;
  if (state.stageZoom === 'fit') {
    w = Math.min(availW, availH * aspect);
    h = w / aspect;
  } else {
    w = 760 * state.stageZoom;
    h = w / aspect;
  }
  return { w: Math.max(220, w), h: Math.max(160, h) };
}

// ---------------- rendering ----------------

export async function renderPage() {
  const page = currentPage();
  const el = pageEl();
  if (!el) return;
  el.innerHTML = '';
  if (!page) return;

  const style = resolvePageStyle(page);
  const { w, h } = pageDisplaySize();
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  el.style.background = style.bg;
  el.dataset.layout = page.layoutId;

  const hasImage = !!(page.image && page.image.blobId);
  const lay = computeLayout(page.layoutId, style.padding, hasImage, w / h);
  const unit = w / DESIGN_WIDTH;

  // ---- image frame ----
  if (lay.image || !hasImage) {
    const frame = document.createElement('div');
    frame.className = 'image-frame';
    const r = lay.image || lay.text;
    if (!hasImage) {
      // empty frame fills the image slot of the layout (or whole page when blank)
      const rr = computeLayout(page.layoutId, style.padding, true, w / h).image || r;
      positionRect(frame, rr, w, h);
      frame.innerHTML = `
        <button class="frame-empty" type="button" aria-label="Add a photograph">
          <span class="fe-inner">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m5 19 5.5-5.5a1.4 1.4 0 0 1 2 0L19 19"/></svg>
            Drop a photograph here,<br>or tap to browse
          </span>
        </button>`;
      frame.querySelector('.frame-empty').addEventListener('click', () => {
        document.getElementById('file-input').click();
      });
      el.appendChild(frame);
    } else {
      // Photographs keep their original aspect ratio: unless the user has
      // explicitly chosen Fill, the frame adapts to the photo's own shape.
      const t = page.image.transform || {};
      let frameRect = lay.image;
      if (!lay.overlay && t.mode !== 'fill') {
        frameRect = frameForImage(lay.image, page.image.width / page.image.height, w / h);
      }
      positionRect(frame, frameRect, w, h);
      if (lay.polaroid) frame.style.boxShadow = 'inset 0 0 0 10px #fff';
      const img = document.createElement('img');
      img.alt = page.image.name || 'Imported photograph';
      const url = await imageURL(page.image.blobId);
      if (url) img.src = url;
      img.draggable = false;
      frame.appendChild(img);
      el.appendChild(frame);
      const applyTransform = () => {
        const fw = frame.clientWidth, fh = frame.clientHeight;
        const p = computeImagePlacement(page.image.width, page.image.height, fw, fh, page.image.transform || {});
        img.style.left = '0';
        img.style.top = '0';
        img.style.width = `${p.drawW}px`;
        img.style.height = `${p.drawH}px`;
        img.style.transform =
          `translate(${p.cx - p.drawW / 2}px, ${p.cy - p.drawH / 2}px) ` +
          `rotate(${p.rotation}deg) scale(${p.flipH ? -1 : 1}, ${p.flipV ? -1 : 1})`;
      };
      if (img.complete) applyTransform(); else img.onload = applyTransform;
      applyTransform();
      wireImageGestures(frame, img, page, applyTransform);
      if (lay.magazine) {
        const rule = document.createElement('div');
        rule.style.cssText = `position:absolute;top:${lay.image.y * 100}%;height:${lay.image.h * 100}%;width:3px;background:${style.accent};left:${(lay.text.x - lay.gap / 2) * 100}%;`;
        el.appendChild(rule);
      }
    }
  }

  // ---- text area ----
  const textArea = document.createElement('div');
  textArea.className = 'text-area';
  positionRect(textArea, lay.text, w, h);
  textArea.style.fontFamily = style.fontPair.body;
  textArea.style.color = style.textColor;
  el.appendChild(textArea);

  for (const block of page.blocks) {
    if (block.hidden) continue;
    textArea.appendChild(buildBlockEl(block, page, style, unit, lay, w, h));
  }
}

function positionRect(el, r, w, h) {
  el.style.position = 'absolute';
  el.style.left = `${r.x * 100}%`;
  el.style.top = `${r.y * 100}%`;
  el.style.width = `${r.w * 100}%`;
  el.style.height = `${r.h * 100}%`;
}

function buildBlockEl(block, page, style, unit, lay, pageW, pageH) {
  const el = document.createElement('div');
  el.className = 'text-block';
  el.dataset.blockId = block.id;
  if (block.id === state.blockId) el.classList.add('selected');
  if (block.locked) el.classList.add('locked-block');
  if (block.style.quote) el.classList.add('fmt-quote');
  if (block.style.dropcap) el.classList.add('fmt-dropcap');

  const s = block.style;
  el.style.fontSize = `${(s.size || 17) * unit}px`;
  el.style.lineHeight = s.lineHeight || 1.6;
  el.style.textAlign = s.align || 'left';
  el.style.opacity = s.opacity != null ? s.opacity : 1;
  el.style.color = s.color || '';
  el.style.fontWeight = s.bold || style.bold ? '700' : '';
  el.style.fontStyle = s.italic ? 'italic' : '';
  el.style.textDecoration = s.underline ? 'underline' : '';
  el.style.width = lay.overlay ? '' : `${s.width || 100}%`;
  if (s.align === 'center' && !lay.overlay) el.style.marginInline = 'auto';
  if (s.align === 'right' && !lay.overlay) el.style.marginLeft = 'auto';
  if (s.rotation) el.style.rotate = `${s.rotation}deg`;
  if (s.bg) {
    el.style.background = s.bg;
    el.style.padding = '0.6em 0.8em';
    el.style.borderRadius = '0.5em';
  } else if (lay.card) {
    el.style.background = hexWithAlpha(style.bg, 0.82);
    el.style.padding = '0.9em 1.1em';
    el.style.borderRadius = '0.7em';
    el.style.backdropFilter = 'blur(6px)';
    el.style.boxShadow = '0 6px 24px rgba(0,0,0,0.18)';
  }

  if (lay.overlay) {
    const pos = block.pos || { x: 0.08, y: 0.6, w: 0.45 };
    el.style.position = 'absolute';
    el.style.left = `${pos.x * 100}%`;
    el.style.top = `${pos.y * 100}%`;
    el.style.width = `${(pos.w || 0.45) * 100}%`;
  }

  // label
  if (block.type !== 'free') {
    const label = document.createElement('div');
    label.className = 'block-label';
    label.style.fontFamily = style.fontPair.heading;
    label.style.color = style.accent;
    label.textContent = noteTypeLabel(block);
    el.appendChild(label);
  }

  // copy button
  const copyBtn = document.createElement('button');
  copyBtn.className = 'block-copy';
  copyBtn.title = 'Copy this text';
  copyBtn.setAttribute('aria-label', `Copy ${noteTypeLabel(block)} text`);
  copyBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:15px;height:15px"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
  copyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    el.dispatchEvent(new CustomEvent('pn-copy-block', { bubbles: true, detail: { blockId: block.id } }));
  });
  el.appendChild(copyBtn);

  // editable text
  const text = document.createElement('div');
  text.className = 'block-text';
  text.contentEditable = block.locked ? 'false' : 'plaintext-only';
  if (text.contentEditable !== 'plaintext-only' && !block.locked) text.contentEditable = 'true';
  text.spellcheck = true;
  text.setAttribute('role', 'textbox');
  text.setAttribute('aria-multiline', 'true');
  text.setAttribute('aria-label', `${noteTypeLabel(block)} text`);
  text.dataset.placeholder = noteType(block.type).placeholder;
  text.textContent = block.text || '';
  el.appendChild(text);

  text.addEventListener('focus', () => {
    if (state.blockId !== block.id) {
      state.blockId = block.id;
      document.querySelectorAll('.text-block.selected').forEach((n) => n.classList.remove('selected'));
      el.classList.add('selected');
      el.dispatchEvent(new CustomEvent('pn-block-selected', { bubbles: true }));
    }
  });
  let typingSnapshotTaken = false;
  text.addEventListener('beforeinput', () => {
    if (!typingSnapshotTaken) { snapshot(); typingSnapshotTaken = true; setTimeout(() => (typingSnapshotTaken = false), 4000); }
  });
  text.addEventListener('input', () => {
    block.text = text.innerText.replace(/ /g, ' ');
    commit('text');
  });
  text.addEventListener('paste', (e) => {
    // force plain-text paste in browsers without plaintext-only support
    if (text.contentEditable === 'true') {
      e.preventDefault();
      const t = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, t);
    }
  });

  // speaker
  const sp = speakerLine(block);
  if (sp) {
    const spEl = document.createElement('div');
    spEl.className = 'block-speaker';
    spEl.textContent = sp;
    el.appendChild(spEl);
  }

  // selection + overlay dragging
  el.addEventListener('pointerdown', (e) => {
    if (state.blockId !== block.id) {
      state.blockId = block.id;
      document.querySelectorAll('.text-block.selected').forEach((n) => n.classList.remove('selected'));
      el.classList.add('selected');
      el.dispatchEvent(new CustomEvent('pn-block-selected', { bubbles: true }));
    }
    if (lay.overlay && !block.locked && e.target === el) {
      startBlockDrag(e, el, block, pageW, pageH);
    }
  });
  if (lay.overlay && !block.locked) {
    // drag with handle = anywhere on the card except the editable text
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.block-text') || e.target.closest('.block-copy')) return;
      startBlockDrag(e, el, block, pageW, pageH);
    });
  }
  return el;
}

function hexWithAlpha(hex, a) {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function startBlockDrag(e, el, block, pageW, pageH) {
  e.preventDefault();
  snapshot();
  const startX = e.clientX, startY = e.clientY;
  const pos = { ...(block.pos || { x: 0.08, y: 0.6, w: 0.45 }) };
  const move = (ev) => {
    let nx = pos.x + (ev.clientX - startX) / pageW;
    let ny = pos.y + (ev.clientY - startY) / pageH;
    // gentle snapping to thirds and centre
    for (const g of [0, 0.5 - (pos.w || 0.45) / 2, 1 / 3, 2 / 3]) {
      if (Math.abs(nx - g) < 0.015) nx = g;
    }
    for (const g of [1 / 3, 0.5, 2 / 3]) if (Math.abs(ny - g) < 0.015) ny = g;
    nx = Math.max(0, Math.min(0.95, nx));
    ny = Math.max(0, Math.min(0.95, ny));
    block.pos = { ...pos, x: nx, y: ny };
    el.style.left = `${nx * 100}%`;
    el.style.top = `${ny * 100}%`;
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    commit('text');
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

// ---------------- image gestures ----------------

function wireImageGestures(frame, img, page, applyTransform) {
  const t = () => page.image.transform || (page.image.transform = { mode: 'fit', zoom: 1, x: 0, y: 0, rotation: 0, flipH: false, flipV: false });
  const pointers = new Map();
  let dragStart = null;
  let pinchStart = null;

  frame.addEventListener('pointerdown', (e) => {
    if (e.target !== img) return;
    e.preventDefault();
    frame.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      snapshot();
      const tr = t();
      dragStart = { x: e.clientX, y: e.clientY, tx: tr.x || 0, ty: tr.y || 0 };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: t().zoom || 1 };
      dragStart = null;
    }
  });
  frame.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const tr = t();
    if (pointers.size === 2 && pinchStart) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      tr.zoom = Math.max(0.2, Math.min(4, pinchStart.zoom * (dist / pinchStart.dist)));
      applyTransform();
    } else if (dragStart) {
      tr.x = dragStart.tx + (e.clientX - dragStart.x) / frame.clientWidth;
      tr.y = dragStart.ty + (e.clientY - dragStart.y) / frame.clientHeight;
      applyTransform();
    }
  });
  const endPointer = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (pointers.size === 0 && (dragStart || pinchStart !== null)) {
      dragStart = null;
      commit('image');
    }
  };
  frame.addEventListener('pointerup', endPointer);
  frame.addEventListener('pointercancel', endPointer);

  frame.addEventListener('wheel', (e) => {
    e.preventDefault();
    const tr = t();
    tr.zoom = Math.max(0.2, Math.min(4, (tr.zoom || 1) * (e.deltaY < 0 ? 1.06 : 0.94)));
    tr.mode = tr.mode || 'fill';
    applyTransform();
    clearTimeout(frame._wheelTimer);
    frame._wheelTimer = setTimeout(() => commit('image'), 350);
  }, { passive: false });
}
