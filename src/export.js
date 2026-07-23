// PhotoNotes — export engine.
// Renders compositions to canvas (JPG/PNG/PDF) and writes text exports
// (TXT/Markdown/JSON/CSV) plus a store-mode ZIP. Everything runs locally.

import { db, blobToDataURL } from '../storage/db.js';
import { noteType, templateById, fontPairById, pageFormatById } from '../templates/templates.js';
import { computeLayout, computeImagePlacement, frameForImage, DESIGN_WIDTH } from './layout.js';
import { buildPdf, canvasToPdfPage } from './pdf.js';

// ---------------- filename helpers ----------------

export function slug(text) {
  return (text || 'Untitled')
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'Untitled';
}

export function timestamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}`;
}

export function projectFilename(project, ext) {
  return `${slug(project.title)}_PhotoNotes_${timestamp()}.${ext}`;
}

export function pageTextFilename(project, pageIndex, block) {
  const label = block ? slug(noteTypeLabel(block)) : 'Notes';
  return `${slug(project.title)}_Photo-${String(pageIndex + 1).padStart(3, '0')}_${label}.txt`;
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---------------- text exports ----------------

export function noteTypeLabel(block) {
  if (block.type === 'custom' && block.customLabel) return block.customLabel;
  return noteType(block.type).label;
}

export function speakerLine(block) {
  if (!block.speakerMode) return '';
  if (block.speakerMode === 'anon') return '— Anonymous';
  if (block.speakerName) return `— ${block.speakerName}`;
  return '';
}

export function blockPlainText(block, { includeMeta = true } = {}) {
  let out = '';
  if (includeMeta) out += `[${noteTypeLabel(block)}]\n`;
  out += (block.text || '').replace(/\r\n/g, '\n');
  const sp = speakerLine(block);
  if (sp) out += `\n${sp}`;
  return out;
}

export function pagePlainText(project, page, index, { includeMeta = true } = {}) {
  const lines = [];
  if (includeMeta) {
    lines.push(`Photo ${index + 1}${page.image ? ` — ${page.image.name}` : ''}`);
    lines.push(`Project: ${project.title}`);
    if (page.created) lines.push(`Created: ${new Date(page.created).toLocaleString()}`);
    if (page.updated) lines.push(`Updated: ${new Date(page.updated).toLocaleString()}`);
    lines.push('');
  }
  const blocks = page.blocks.filter((b) => (b.text || '').trim());
  lines.push(blocks.map((b) => blockPlainText(b, { includeMeta })).join('\n\n'));
  return lines.join('\n');
}

export function projectPlainText(project, { includeMeta = true } = {}) {
  const parts = [`${project.title}`, `PhotoNotes by Storitellah — https://storitellah.com`, ''];
  project.pages.forEach((page, i) => {
    parts.push('──────────────────────────────');
    parts.push(pagePlainText(project, page, i, { includeMeta }));
    parts.push('');
  });
  return parts.join('\n');
}

export function projectMarkdown(project, { includeMeta = true } = {}) {
  const parts = [`# ${project.title}`, ''];
  project.pages.forEach((page, i) => {
    parts.push(`## Photo ${i + 1}${page.image ? ` — ${page.image.name}` : ''}`, '');
    for (const b of page.blocks) {
      if (!(b.text || '').trim()) continue;
      if (includeMeta) parts.push(`### ${noteTypeLabel(b)}`, '');
      const isQuote = ['quote', 'interview', 'conversation'].includes(b.type) || b.style.quote;
      const text = (b.text || '').split('\n').map((l) => (isQuote ? `> ${l}` : l)).join('\n');
      parts.push(text);
      const sp = speakerLine(b);
      if (sp) parts.push('', isQuote ? `> ${sp}` : sp);
      parts.push('');
    }
  });
  return parts.join('\n');
}

export function projectCSV(project) {
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const rows = [['photo_number', 'photo_filename', 'note_type', 'speaker', 'text', 'created', 'updated'].join(',')];
  project.pages.forEach((page, i) => {
    for (const b of page.blocks) {
      if (!(b.text || '').trim()) continue;
      rows.push([
        i + 1,
        page.image ? page.image.name : '',
        noteTypeLabel(b),
        speakerLine(b).replace(/^—\s*/, ''),
        b.text || '',
        page.created ? new Date(page.created).toISOString() : '',
        page.updated ? new Date(page.updated).toISOString() : '',
      ].map(esc).join(','));
    }
  });
  return rows.join('\r\n');
}

/** Full project backup, images embedded as data URLs. */
export async function projectBackupJSON(project) {
  const backup = {
    app: 'PhotoNotes by Storitellah',
    format: 'photonotes-backup',
    version: 1,
    exported: new Date().toISOString(),
    project: JSON.parse(JSON.stringify(project)),
    images: {},
  };
  for (const page of project.pages) {
    if (page.image && page.image.blobId && !backup.images[page.image.blobId]) {
      const blob = await db.getImage(page.image.blobId);
      if (blob) backup.images[page.image.blobId] = await blobToDataURL(blob);
    }
  }
  return JSON.stringify(backup);
}

// ---------------- ZIP (store method, no compression) ----------------

function crc32(bytes) {
  let table = crc32.t;
  if (!table) {
    table = crc32.t = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < bytes.length; i++) c = (c >>> 8) ^ table[(c ^ bytes[i]) & 0xff];
  return (c ^ -1) >>> 0;
}

/** files: [{name, data: Uint8Array|string}] → ZIP blob */
export function makeZip(files) {
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // store
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, data.length, true);
    cd.setUint32(24, data.length, true);
    cd.setUint16(28, nameBytes.length, true);
    cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }

  let cdSize = 0;
  for (const c of central) cdSize += c.length;
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

// ---------------- canvas composition renderer ----------------

const imageCache = new Map(); // blobId -> Promise<HTMLImageElement|ImageBitmap>

export async function loadPageImage(page) {
  if (!page.image || !page.image.blobId) return null;
  const id = page.image.blobId;
  if (!imageCache.has(id)) {
    imageCache.set(
      id,
      db.getImage(id).then((blob) => {
        if (!blob) return null;
        if ('createImageBitmap' in window) {
          return createImageBitmap(blob).catch(() => blobToImageEl(blob));
        }
        return blobToImageEl(blob);
      })
    );
  }
  return imageCache.get(id);
}

export function evictImageCache(blobId) {
  imageCache.delete(blobId);
}

function blobToImageEl(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image decode failed')); };
    img.src = url;
  });
}

function resolvePageStyle(page) {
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

export function pageExportSize(page, custom) {
  if (custom && custom.w && custom.h) return { w: custom.w, h: custom.h };
  const f = pageFormatById(page.formatId);
  return { w: f.w, h: f.h };
}

function wrapText(ctx, text, maxWidth) {
  const out = [];
  for (const rawLine of String(text).split('\n')) {
    if (!rawLine) { out.push(''); continue; }
    const words = rawLine.split(/\s+/);
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

/**
 * Render one page to a canvas.
 * opts: { width, height, includeCredit }
 */
export async function renderPageToCanvas(project, page, opts = {}) {
  const size = pageExportSize(page, opts.custom);
  const W = opts.width || size.w;
  const H = opts.height || Math.round(W * (size.h / size.w));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const style = resolvePageStyle(page);
  const unit = W / DESIGN_WIDTH; // design-unit scale

  // background
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, W, H);

  const img = await loadPageImage(page);
  const lay = computeLayout(page.layoutId, style.padding, !!img, W / H);

  // ---- image ----
  if (img && lay.image) {
    // Match the editor: outside Fill mode the frame adapts to the
    // photograph's own aspect ratio, so nothing is cropped.
    const t0 = page.image.transform || {};
    const iw0 = img.width || img.naturalWidth;
    const ih0 = img.height || img.naturalHeight;
    let frameRect = lay.image;
    if (!lay.overlay && t0.mode !== 'fill') {
      frameRect = frameForImage(lay.image, iw0 / ih0, W / H);
    }
    const fx = frameRect.x * W, fy = frameRect.y * H;
    const fw = frameRect.w * W, fh = frameRect.h * H;
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();
    const iw = img.width || img.naturalWidth;
    const ih = img.height || img.naturalHeight;
    const p = computeImagePlacement(iw, ih, fw, fh, page.image.transform || {});
    ctx.translate(fx + p.cx, fy + p.cy);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.scale(p.flipH ? -1 : 1, p.flipV ? -1 : 1);
    ctx.drawImage(img, -p.drawW / 2, -p.drawH / 2, p.drawW, p.drawH);
    ctx.restore();

    if (lay.polaroid) {
      // white matte frame around the photo
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(6, W * 0.012);
      ctx.strokeRect(fx + ctx.lineWidth / 2, fy + ctx.lineWidth / 2, fw - ctx.lineWidth, fh - ctx.lineWidth);
      ctx.restore();
    }
    if (lay.magazine) {
      ctx.fillStyle = style.accent;
      const rule = Math.max(3, W * 0.004);
      const rx = lay.text.x * W - lay.gap * W * 0.5;
      ctx.fillRect(rx, lay.image.y * H, rule, lay.image.h * H);
    }
  }

  // ---- text blocks ----
  const blocks = page.blocks.filter((b) => !b.hidden && (b.text || '').trim());
  if (lay.overlay) {
    for (const b of blocks) drawOverlayBlock(ctx, b, style, W, H, unit, lay.card);
  } else {
    drawFlowBlocks(ctx, blocks, style, lay.text, W, H, unit);
  }

  // ---- optional export credit ----
  if (opts.includeCredit) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = style.textColor;
    ctx.font = `${Math.max(10, 11 * unit)}px ${style.fontPair.heading}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Made with love ❤️ by Storitellah', W - 14 * unit, H - 10 * unit);
    ctx.restore();
  }

  return canvas;
}

function blockFont(b, style, unit, part) {
  const size = (b.style.size || 17) * unit * (part === 'label' ? 0.62 : part === 'speaker' ? 0.82 : 1);
  const italic = part === 'speaker' || b.style.italic || (part === 'body' && b.style.quote) ? 'italic ' : '';
  const bold = (part === 'label' || b.style.bold || style.bold) ? '700 ' : '400 ';
  const family = part === 'label' ? style.fontPair.heading : style.fontPair.body;
  return `${italic}${bold}${size}px ${family}`;
}

function drawBlockInto(ctx, b, style, rect, unit) {
  // rect: {x,y,w} in px; returns height consumed in px
  const align = b.style.align || 'left';
  const bodySize = (b.style.size || 17) * unit;
  const lineH = bodySize * (b.style.lineHeight || 1.6);
  const paraGap = bodySize * (b.style.paraSpacing != null ? b.style.paraSpacing : 0.8);
  const quoteIndent = b.style.quote ? bodySize * 0.9 : 0;
  const width = rect.w * ((b.style.width || 100) / 100) - quoteIndent;
  const originX = align === 'right' ? rect.x + rect.w : align === 'center' ? rect.x + rect.w / 2 : rect.x + quoteIndent;

  ctx.save();
  ctx.globalAlpha = b.style.opacity != null ? b.style.opacity : 1;
  if (b.style.rotation) {
    ctx.translate(rect.x + rect.w / 2, rect.y);
    ctx.rotate((b.style.rotation * Math.PI) / 180);
    ctx.translate(-(rect.x + rect.w / 2), -rect.y);
  }
  ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left';
  ctx.textBaseline = 'alphabetic';

  // measure first (for optional background)
  ctx.font = blockFont(b, style, unit, 'body');
  const lines = wrapText(ctx, b.text || '', width);
  const label = noteTypeLabelSafe(b);
  const speaker = speakerLine(b);
  const labelH = label ? bodySize * 0.62 * 1.6 : 0;
  const speakerH = speaker ? bodySize * 0.82 * 1.7 : 0;
  let totalH = labelH;
  for (const ln of lines) totalH += ln === '' ? paraGap : lineH;
  totalH += speakerH;

  if (b.style.bg) {
    ctx.save();
    ctx.fillStyle = b.style.bg;
    const padB = bodySize * 0.55;
    roundRect(ctx, rect.x - padB, rect.y - padB, rect.w * ((b.style.width || 100) / 100) + padB * 2, totalH + padB * 2, bodySize * 0.4);
    ctx.fill();
    ctx.restore();
  }

  let y = rect.y;
  if (label) {
    ctx.font = blockFont(b, style, unit, 'label');
    ctx.fillStyle = style.accent;
    ctx.fillText(label.toUpperCase(), originX, y + bodySize * 0.62);
    y += labelH;
  }

  ctx.font = blockFont(b, style, unit, 'body');
  ctx.fillStyle = b.style.color || style.textColor;
  const underline = b.style.underline;
  for (const ln of lines) {
    if (ln === '') { y += paraGap; continue; }
    ctx.fillText(ln, originX, y + bodySize * 0.85);
    if (underline && ln) {
      const w = ctx.measureText(ln).width;
      const ux = align === 'center' ? originX - w / 2 : align === 'right' ? originX - w : originX;
      ctx.fillRect(ux, y + bodySize * 0.98, w, Math.max(1, bodySize * 0.05));
    }
    y += lineH;
  }
  if (b.style.quote) {
    ctx.fillStyle = style.accent;
    ctx.fillRect(rect.x, rect.y + labelH, Math.max(2, bodySize * 0.12), y - rect.y - labelH);
  }
  if (speaker) {
    ctx.font = blockFont(b, style, unit, 'speaker');
    ctx.fillStyle = b.style.color || style.textColor;
    ctx.globalAlpha *= 0.8;
    ctx.fillText(speaker, originX, y + bodySize * 0.8);
    y += speakerH;
  }
  ctx.restore();
  return totalH;
}

function noteTypeLabelSafe(b) {
  if (b.type === 'free') return '';
  return noteTypeLabel(b);
}

function drawFlowBlocks(ctx, blocks, style, textRect, W, H, unit) {
  const rect = { x: textRect.x * W, y: textRect.y * H, w: textRect.w * W, h: textRect.h * H };
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
  ctx.clip();
  let y = rect.y;
  const gap = 22 * unit;
  for (const b of blocks) {
    const h = drawBlockInto(ctx, b, style, { x: rect.x, y, w: rect.w }, unit);
    y += h + gap;
    if (y > rect.y + rect.h) break;
  }
  ctx.restore();
}

function drawOverlayBlock(ctx, b, style, W, H, unit, card) {
  const pos = b.pos || { x: 0.08, y: 0.62, w: 0.5 };
  const rect = { x: pos.x * W, y: pos.y * H, w: (pos.w || 0.5) * W };
  if (card && !b.style.bg) {
    // draw a soft glass card behind
    ctx.save();
    ctx.font = blockFont(b, style, unit, 'body');
    const bodySize = (b.style.size || 17) * unit;
    const lines = wrapText(ctx, b.text || '', rect.w * ((b.style.width || 100) / 100));
    const lineH = bodySize * (b.style.lineHeight || 1.6);
    let h = lines.length * lineH + bodySize * 2.4;
    if (speakerLine(b)) h += bodySize * 1.4;
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = style.bg;
    roundRect(ctx, rect.x - bodySize, rect.y - bodySize, rect.w + bodySize * 2, h, bodySize * 0.8);
    ctx.fill();
    ctx.restore();
  }
  drawBlockInto(ctx, b, style, rect, unit);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------- high-level export operations ----------------

export async function exportPageImage(project, page, { format = 'jpg', width, quality = 0.92, includeCredit = false } = {}) {
  const canvas = await renderPageToCanvas(project, page, { width, includeCredit });
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((res) => canvas.toBlob(res, mime, quality));
  return blob;
}

export async function exportPdf(project, pages, { width = 2480, quality = 0.92, includeCredit = false } = {}) {
  const pdfPages = [];
  for (const page of pages) {
    const canvas = await renderPageToCanvas(project, page, { width, includeCredit });
    pdfPages.push(await canvasToPdfPage(canvas, quality));
  }
  return buildPdf(pdfPages, { title: project.title });
}

/** Does exporting at exportW upscale the source photo? */
export function upscaleWarning(page, exportW) {
  if (!page.image) return false;
  const lay = computeLayout(page.layoutId, 4, true, 1.5);
  const frameW = (lay.image ? lay.image.w : 1) * exportW;
  return page.image.width < frameW * 0.9;
}
