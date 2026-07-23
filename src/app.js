// PhotoNotes by Storitellah — application entry point and UI wiring.
// Local-first: nothing in this file (or anywhere in PhotoNotes) uploads
// photographs, writing, or project data.

import { db, dataURLToBlob } from '../storage/db.js';
import {
  state, newProject, newPage, newBlock, currentPage, currentBlock,
  subscribe, commit, snapshot, undo, redo, saveNow, loadProject, useProject,
  onSaveStatus, applySettings, saveSettings, getMilestones, setMilestone, uid,
} from './state.js';
import { NOTE_TYPES, noteType, LAYOUTS, TEMPLATES, templateById, FONT_PAIRS, PAGE_FORMATS } from '../templates/templates.js';
import { renderPage, imageURL, releaseImageURL, pageDisplaySize } from './editor.js';
import { readExif } from './exif.js';
import { randomPrompt, randomEncouragement, randomEthicsReminder, MILESTONES } from '../prompts/prompts.js';
import { toast, openModal, closeModal, initModalChrome, initFooterClock, h } from './ui.js';
import {
  openExportModal, openSupportModal, openFeedbackModal, openSettingsModal,
  openPrivacyModal, openHelpModal, openWorkshopModal, openFindReplaceModal,
} from './modals.js';
import { blockPlainText, pagePlainText, projectBackupJSON, projectFilename, download, evictImageCache, renderPageToCanvas } from './export.js';
import { buildDemoProject } from '../demo-projects/demo.js';

const $ = (id) => document.getElementById(id);

// ============================================================ boot

async function boot() {
  applySettings();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
  initModalChrome();
  initFooterClock();
  wireToolbar();
  wireSidebar();
  wireProps();
  wireImport();
  wireStage();
  wireMobileTabs();
  wireKeyboard();
  wireNetworkStatus();
  registerServiceWorker();

  onSaveStatus((s) => {
    const el = $('save-status');
    el.textContent = s === 'saving' ? 'Saving…' : s === 'error' ? 'Save failed' : 'Saved';
    el.classList.toggle('saving', s === 'saving');
  });

  // restore last project or start fresh
  const lastId = localStorage.getItem('photonotes-last-project');
  let loaded = false;
  if (lastId) loaded = await loadProject(lastId).catch(() => false);
  if (!loaded) useProject(newProject());

  subscribe(onStateChange);
  onStateChange('all');

  new ResizeObserver(() => renderPage()).observe($('stage'));
}

function onStateChange(scope) {
  $('project-title').value = state.project.title;
  if (scope === 'text') {
    updateStats();
    renderBlockListThrottled();
    return;
  }
  renderPage();
  renderPageList();
  renderFilmstrip();
  renderBlockList();
  renderTemplateList();
  renderLayoutList();
  updateProps();
  updateStats();
  updateImageInfo();
  renderMilestones();
}

let blockListTimer = null;
function renderBlockListThrottled() {
  clearTimeout(blockListTimer);
  blockListTimer = setTimeout(renderBlockList, 600);
}

// ============================================================ toolbar

function wireToolbar() {
  $('project-title').addEventListener('change', (e) => {
    snapshot();
    state.project.title = e.target.value.trim() || 'Untitled Project';
    commit('title');
    renderProjectList();
  });

  $('btn-new-project').addEventListener('click', createNewProject);
  $('btn-open-project').addEventListener('click', () => { switchSideTab('projects'); renderProjectList(); });
  $('btn-save').addEventListener('click', async () => { await saveNow(); toast('Project saved on this device.', 'ok'); maybeMilestone('reflection-saved'); });
  $('btn-undo').addEventListener('click', () => undo() || toast('Nothing to undo.'));
  $('btn-redo').addEventListener('click', () => redo() || toast('Nothing to redo.'));
  $('btn-add-photo').addEventListener('click', () => $('file-input').click());
  $('btn-add-text').addEventListener('click', addTextBlock);
  $('btn-templates').addEventListener('click', () => switchSideTab('templates'));
  $('btn-preview').addEventListener('click', openPreview);
  $('btn-export').addEventListener('click', openExportModal);
  $('btn-workshop').addEventListener('click', openWorkshopModal);
  $('btn-settings').addEventListener('click', openSettingsModal);
  $('btn-help').addEventListener('click', openHelpModal);

  $('btn-support').addEventListener('click', openSupportModal);
  $('btn-feedback').addEventListener('click', openFeedbackModal);
  $('btn-privacy').addEventListener('click', openPrivacyModal);
}

function createNewProject() {
  saveNow();
  useProject(newProject());
  toast('New project started.');
}

async function openPreview() {
  openModal('Preview', async (body) => {
    const wrap = h('div', { class: 'export-preview-wrap' }, 'Rendering…');
    body.append(
      h('p', {}, 'This is how the current page will look when exported.'),
      wrap,
      h('div', { class: 'modal-actions' },
        h('button', { class: 'primary', onclick: () => { closeModal(); openExportModal(); } }, 'Export…')),
    );
    try {
      const canvas = await renderPageToCanvas(state.project, currentPage(), { width: 900, includeCredit: state.project.settings.footerCredit });
      canvas.style.maxWidth = '100%';
      wrap.innerHTML = '';
      wrap.appendChild(canvas);
    } catch (err) {
      console.error(err);
      wrap.textContent = 'Preview failed.';
    }
  });
}

function addTextBlock() {
  const page = currentPage();
  if (!page) return;
  snapshot();
  const b = newBlock('thought');
  // stagger overlay positions so new blocks don't stack exactly
  b.pos = { x: 0.08 + (page.blocks.length % 4) * 0.05, y: 0.15 + (page.blocks.length % 5) * 0.14, w: 0.45 };
  page.blocks.push(b);
  state.blockId = b.id;
  commit('all');
  toast('Text block added.');
}

// ============================================================ sidebar

function switchSideTab(name) {
  document.querySelectorAll('.side-tab').forEach((t) => {
    const active = t.dataset.panel === name;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', active);
  });
  document.querySelectorAll('.side-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${name}`));
  if (window.innerWidth <= 860) document.body.dataset.mview = 'design';
}

function wireSidebar() {
  document.querySelectorAll('.side-tab').forEach((t) =>
    t.addEventListener('click', () => switchSideTab(t.dataset.panel)));
  $('btn-add-page').addEventListener('click', addPage);
  $('btn-add-block-side').addEventListener('click', addTextBlock);
  $('btn-new-project-side').addEventListener('click', createNewProject);
  $('btn-import-backup').addEventListener('click', () => $('backup-input').click());
  $('btn-load-demo').addEventListener('click', loadDemo);
  $('backup-input').addEventListener('change', importBackupFile);
  renderProjectList();
}

async function loadDemo() {
  try {
    toast('Building demo project…');
    const project = await buildDemoProject();
    await saveNow();
    useProject(project);
    await saveNow();
    renderProjectList();
    toast('Demo project loaded — explore and edit freely.', 'ok');
  } catch (err) {
    console.error(err);
    toast('Could not build the demo project.');
  }
}

function addPage() {
  snapshot();
  const p = newPage();
  state.project.pages.push(p);
  state.pageIndex = state.project.pages.length - 1;
  state.blockId = p.blocks[0].id;
  commit('all');
}

function gotoPage(i) {
  state.pageIndex = i;
  const p = currentPage();
  state.blockId = p && p.blocks[0] ? p.blocks[0].id : null;
  onStateChange('all');
}

function renderPageList() {
  const list = $('page-list');
  list.innerHTML = '';
  state.project.pages.forEach((page, i) => {
    const li = document.createElement('li');
    li.className = `page-item${i === state.pageIndex ? ' active' : ''}`;
    li.draggable = true;
    li.dataset.index = i;

    const thumb = document.createElement(page.image ? 'img' : 'div');
    thumb.className = `thumb${page.image ? '' : ' empty'}`;
    if (page.image) { thumb.alt = ''; imageURL(page.image.blobId).then((u) => { if (u) thumb.src = u; }); }
    else thumb.textContent = 'No photo';

    const meta = h('div', { class: 'meta' },
      h('div', { class: 'name' }, page.image ? page.image.name : `Page ${i + 1}`),
      h('div', { class: 'sub' }, `${page.blocks.filter((b) => (b.text || '').trim()).length} note${page.blocks.filter((b) => (b.text || '').trim()).length === 1 ? '' : 's'} · ${templateById(page.templateId).label}`));

    const actions = h('div', { class: 'row-actions' },
      h('button', { class: 'mini-btn icon ghost', title: 'Duplicate page', 'aria-label': `Duplicate page ${i + 1}`, onclick: (e) => { e.stopPropagation(); duplicatePage(i); } }, '⧉'),
      h('button', { class: 'mini-btn icon ghost danger', title: 'Delete page', 'aria-label': `Delete page ${i + 1}`, onclick: (e) => { e.stopPropagation(); deletePage(i); } }, '🗑'));

    li.append(thumb, meta, actions);
    li.addEventListener('click', () => gotoPage(i));
    li.addEventListener('dragstart', (e) => { li.classList.add('dragging'); e.dataTransfer.setData('text/pn-page', String(i)); });
    li.addEventListener('dragend', () => li.classList.remove('dragging'));
    li.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/pn-page')) e.preventDefault(); });
    li.addEventListener('drop', (e) => {
      const from = +e.dataTransfer.getData('text/pn-page');
      if (Number.isNaN(from) || from === i) return;
      e.preventDefault();
      snapshot();
      const [moved] = state.project.pages.splice(from, 1);
      state.project.pages.splice(i, 0, moved);
      state.pageIndex = i;
      commit('all');
    });
    list.appendChild(li);
  });
}

function duplicatePage(i) {
  snapshot();
  const copy = JSON.parse(JSON.stringify(state.project.pages[i]));
  copy.id = uid();
  copy.blocks.forEach((b) => (b.id = uid()));
  state.project.pages.splice(i + 1, 0, copy);
  state.pageIndex = i + 1;
  commit('all');
  toast('Page duplicated.');
}

function deletePage(i) {
  const page = state.project.pages[i];
  const hasContent = page.image || page.blocks.some((b) => (b.text || '').trim());
  const doDelete = () => {
    snapshot();
    state.project.pages.splice(i, 1);
    if (!state.project.pages.length) state.project.pages.push(newPage());
    state.pageIndex = Math.min(state.pageIndex, state.project.pages.length - 1);
    commit('all');
    toast('Page deleted.');
  };
  if (!hasContent) return doDelete();
  openModal('Delete page?', (body) => body.append(
    h('p', {}, `Page ${i + 1} contains ${page.image ? 'a photograph' : ''}${page.image && page.blocks.some((b) => b.text.trim()) ? ' and ' : ''}${page.blocks.some((b) => b.text.trim()) ? 'writing' : ''}. This cannot be undone after you close the project.`),
    h('div', { class: 'modal-actions' },
      h('button', { class: 'primary', style: 'background:var(--danger)', onclick: () => { closeModal(); doDelete(); } }, 'Delete page'),
      h('button', { class: 'mini-btn', onclick: closeModal }, 'Cancel')),
  ));
}

function renderFilmstrip() {
  const strip = $('filmstrip');
  strip.innerHTML = '';
  state.project.pages.forEach((page, i) => {
    const b = document.createElement('button');
    b.className = `film-thumb${i === state.pageIndex ? ' active' : ''}${page.image ? '' : ' empty'}`;
    b.setAttribute('aria-label', `Go to page ${i + 1}`);
    if (page.image) {
      const img = document.createElement('img');
      img.alt = '';
      imageURL(page.image.blobId).then((u) => { if (u) img.src = u; });
      b.appendChild(img);
    } else {
      b.textContent = `Page ${i + 1}`;
    }
    b.appendChild(h('span', { class: 'fnum' }, String(i + 1)));
    b.addEventListener('click', () => gotoPage(i));
    strip.appendChild(b);
  });
  const add = h('button', { class: 'film-add', title: 'Add page', 'aria-label': 'Add page', onclick: addPage }, '+');
  strip.appendChild(add);
}

// ---- block list ----

function renderBlockList() {
  const list = $('block-list');
  const page = currentPage();
  list.innerHTML = '';
  if (!page) return;
  page.blocks.forEach((b, i) => {
    const li = document.createElement('li');
    li.className = `block-item${b.id === state.blockId ? ' active' : ''}${b.hidden ? ' hidden-block' : ''}`;
    li.append(
      h('div', { class: 'b-type' }, blockLabel(b)),
      h('div', { class: 'b-preview' }, (b.text || '').trim() || '(empty)'),
      h('div', { class: 'b-actions' },
        h('button', { class: 'mini-btn icon ghost', title: 'Move up', 'aria-label': 'Move block up', onclick: (e) => { e.stopPropagation(); moveBlock(i, -1); } }, '↑'),
        h('button', { class: 'mini-btn icon ghost', title: 'Move down', 'aria-label': 'Move block down', onclick: (e) => { e.stopPropagation(); moveBlock(i, 1); } }, '↓'),
        h('button', { class: 'mini-btn icon ghost', title: 'Copy text', 'aria-label': 'Copy block text', onclick: (e) => { e.stopPropagation(); copyBlock(b); } }, '⧉'),
        h('button', { class: 'mini-btn icon ghost', title: b.hidden ? 'Show' : 'Hide', 'aria-label': b.hidden ? 'Show block' : 'Hide block', onclick: (e) => { e.stopPropagation(); snapshot(); b.hidden = !b.hidden; commit('all'); } }, b.hidden ? '👁' : '–'),
        h('button', { class: 'mini-btn icon ghost danger', title: 'Delete', 'aria-label': 'Delete block', onclick: (e) => { e.stopPropagation(); deleteBlock(b.id); } }, '🗑')),
    );
    li.addEventListener('click', () => { state.blockId = b.id; onStateChange('all'); });
    list.appendChild(li);
  });
}

function blockLabel(b) {
  return b.type === 'custom' && b.customLabel ? b.customLabel : noteType(b.type).label;
}

function moveBlock(i, dir) {
  const page = currentPage();
  const j = i + dir;
  if (j < 0 || j >= page.blocks.length) return;
  snapshot();
  const [b] = page.blocks.splice(i, 1);
  page.blocks.splice(j, 0, b);
  commit('all');
}

function deleteBlock(id) {
  const page = currentPage();
  const b = page.blocks.find((x) => x.id === id);
  const doIt = () => {
    snapshot();
    page.blocks = page.blocks.filter((x) => x.id !== id);
    if (!page.blocks.length) page.blocks.push(newBlock('free'));
    if (state.blockId === id) state.blockId = page.blocks[0].id;
    commit('all');
  };
  if (!(b.text || '').trim()) return doIt();
  openModal('Delete this text block?', (body) => body.append(
    h('p', {}, 'This block contains writing. Deleting it cannot be undone once the project closes.'),
    h('div', { class: 'modal-actions' },
      h('button', { class: 'primary', style: 'background:var(--danger)', onclick: () => { closeModal(); doIt(); } }, 'Delete block'),
      h('button', { class: 'mini-btn', onclick: closeModal }, 'Cancel')),
  ));
}

async function copyBlock(b) {
  const text = blockPlainText(b, { includeMeta: false });
  if (!text.trim()) return toast('This block is empty.');
  await copyToClipboard(text);
  toast('Copied ✓', 'ok');
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

// ---- templates & layouts ----

function renderTemplateList() {
  const list = $('template-list');
  const page = currentPage();
  list.innerHTML = '';
  for (const tpl of TEMPLATES) {
    const card = h('button', { class: `template-card${page && page.templateId === tpl.id ? ' active' : ''}`, title: tpl.label },
      h('div', { class: 'template-swatch', style: `background:${tpl.swatch[0]}` },
        h('div', { style: `position:absolute;left:10%;bottom:14%;width:55%;height:8%;background:${tpl.swatch[1]};border-radius:2px` }),
        h('div', { style: `position:absolute;left:10%;bottom:28%;width:38%;height:8%;background:${tpl.swatch[1]};opacity:.6;border-radius:2px` })),
      tpl.label);
    card.addEventListener('click', () => applyTemplate(tpl.id));
    list.appendChild(card);
  }
}

function applyTemplate(id) {
  snapshot();
  const tpl = templateById(id);
  const targets = $('template-apply-all').checked ? state.project.pages : [currentPage()];
  for (const page of targets) {
    page.templateId = id;
    page.bg = null;
    page.fontPairId = null;
    page.padding = null;
    if (tpl.layout) page.layoutId = tpl.layout;
  }
  commit('all');
  toast(`Template “${tpl.label}” applied — your writing is untouched.`, 'ok');
}

function renderLayoutList() {
  const list = $('layout-list');
  const page = currentPage();
  list.innerHTML = '';
  for (const lay of LAYOUTS) {
    const thumb = h('div', { class: 'layout-thumb' });
    const [imgS, txtS] = layoutThumbRects(lay);
    thumb.append(
      h('div', { class: 'lt-img', style: imgS }),
      h('div', { class: 'lt-txt', style: txtS }));
    const card = h('button', { class: `layout-card${page && page.layoutId === lay.id ? ' active' : ''}`, title: lay.label }, thumb, lay.label);
    card.addEventListener('click', () => { snapshot(); currentPage().layoutId = lay.id; commit('all'); });
    list.appendChild(card);
  }
}

function layoutThumbRects(lay) {
  const pct = (r) => `left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%`;
  if (lay.kind === 'overlay') return [pct({ x: 4, y: 8, w: 92, h: 84 }), pct({ x: 14, y: 52, w: 48, h: 26 })];
  const f = (lay.imageFrac || 0.5) * 100;
  if (lay.kind === 'row') {
    const img = { x: lay.reverse ? 100 - f + 2 : 6, y: 12, w: f - 10, h: 76 };
    const txt = { x: lay.reverse ? 6 : f + 2, y: 12, w: 100 - f - 10, h: 76 };
    return [pct(img), pct(txt)];
  }
  const img = { x: 8, y: lay.reverse ? 100 - f + 2 : 8, w: 84, h: f - 14 };
  const txt = { x: 8, y: lay.reverse ? 8 : f + 2, w: 84, h: 100 - f - 12 };
  return [pct(img), pct(txt)];
}

// ---- project list ----

async function renderProjectList() {
  const list = $('project-list');
  if (!list) return;
  const projects = (await db.listProjects()).sort((a, b) => b.updated - a.updated);
  list.innerHTML = '';
  for (const p of projects) {
    const photos = p.pages.filter((pg) => pg.image).length;
    const li = h('li', { class: `project-item${state.project && p.id === state.project.id ? ' active' : ''}` },
      h('div', { class: 'p-name' }, p.title),
      h('div', { class: 'p-sub' }, `${p.pages.length} page${p.pages.length === 1 ? '' : 's'} · ${photos} photo${photos === 1 ? '' : 's'} · ${new Date(p.updated).toLocaleDateString()}`),
      h('div', { class: 'p-actions' },
        h('button', { class: 'mini-btn ghost', onclick: async (e) => { e.stopPropagation(); await duplicateProject(p); } }, 'Duplicate'),
        h('button', { class: 'mini-btn ghost', onclick: async (e) => {
          e.stopPropagation();
          const json = await projectBackupJSON(p);
          download(new Blob([json], { type: 'application/json' }), projectFilename(p, 'photonotes.json'));
          toast('Backup exported.', 'ok');
        } }, 'Backup'),
        h('button', { class: 'mini-btn ghost danger', onclick: (e) => { e.stopPropagation(); confirmDeleteProject(p); } }, 'Delete')),
    );
    li.addEventListener('click', async () => {
      await saveNow();
      await loadProject(p.id);
      renderProjectList();
    });
    list.appendChild(li);
  }
}

async function duplicateProject(p) {
  const copy = JSON.parse(JSON.stringify(p));
  copy.id = uid();
  copy.title = `${p.title} (copy)`;
  copy.created = copy.updated = Date.now();
  await db.saveProject(copy);
  renderProjectList();
  toast('Project duplicated.');
}

function confirmDeleteProject(p) {
  openModal('Delete project?', (body) => body.append(
    h('p', {}, `“${p.title}” and its photographs and writing will be permanently removed from this device.`),
    h('p', {}, 'Consider exporting a backup first.'),
    h('div', { class: 'modal-actions' },
      h('button', { class: 'primary', style: 'background:var(--danger)', onclick: async () => {
        closeModal();
        await db.deleteProject(p.id);
        const remaining = await db.listProjects();
        await db.garbageCollectImages(remaining.concat(state.project && state.project.id !== p.id ? [state.project] : []));
        if (state.project && state.project.id === p.id) useProject(newProject());
        renderProjectList();
        toast('Project deleted.');
      } }, 'Delete project'),
      h('button', { class: 'mini-btn', onclick: closeModal }, 'Cancel')),
  ));
}

async function importBackupFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.format !== 'photonotes-backup' || !data.project) throw new Error('Not a PhotoNotes backup');
    // restore images with fresh ids to avoid collisions
    const idMap = {};
    for (const [oldId, dataURL] of Object.entries(data.images || {})) {
      const nid = uid();
      idMap[oldId] = nid;
      await db.saveImage(nid, dataURLToBlob(dataURL));
    }
    const project = data.project;
    project.id = uid();
    for (const page of project.pages) {
      if (page.image && page.image.blobId) page.image.blobId = idMap[page.image.blobId] || null;
    }
    await db.saveProject(project);
    await saveNow();
    useProject(project);
    await saveNow();
    renderProjectList();
    toast(`Imported “${project.title}”.`, 'ok');
  } catch (err) {
    console.error(err);
    toast('That file is not a valid PhotoNotes backup.');
  }
}

// ============================================================ properties panel

function wireProps() {
  // note type select
  const typeSel = $('block-type');
  typeSel.innerHTML = '';
  for (const t of NOTE_TYPES) typeSel.appendChild(h('option', { value: t.id }, t.label));
  typeSel.addEventListener('change', () => {
    const b = currentBlock();
    if (!b) return;
    snapshot();
    b.type = typeSel.value;
    if (['quote', 'interview', 'conversation'].includes(b.type)) b.style.quote = true;
    commit('all');
    refreshPrompt();
    if (b.type === 'quote') maybeMilestone('quote-added');
  });

  $('custom-type').addEventListener('change', (e) => {
    const b = currentBlock();
    if (!b) return;
    snapshot(); b.customLabel = e.target.value; commit('all');
  });

  $('speaker-mode').addEventListener('change', (e) => {
    const b = currentBlock(); if (!b) return;
    snapshot(); b.speakerMode = e.target.value; commit('all');
  });
  $('speaker-name').addEventListener('change', (e) => {
    const b = currentBlock(); if (!b) return;
    snapshot(); b.speakerName = e.target.value; commit('all');
  });

  $('btn-another-prompt').addEventListener('click', refreshPrompt);
  $('btn-hide-prompt').addEventListener('click', () => { $('prompt-box').hidden = true; });

  $('btn-copy-block').addEventListener('click', () => { const b = currentBlock(); if (b) copyBlock(b); });
  $('btn-copy-all').addEventListener('click', async () => {
    const text = pagePlainText(state.project, currentPage(), state.pageIndex, { includeMeta: false });
    if (!text.trim()) return toast('There is no writing on this page yet.');
    await copyToClipboard(text);
    toast('All text copied ✓', 'ok');
  });
  $('btn-focus-write').addEventListener('click', () => {
    document.body.classList.toggle('focus-writing');
    renderPage();
  });
  $('btn-find-replace').addEventListener('click', openFindReplaceModal);

  // typography
  const fontSel = $('font-pair');
  fontSel.innerHTML = '';
  for (const f of FONT_PAIRS) fontSel.appendChild(h('option', { value: f.id }, f.label));
  fontSel.addEventListener('change', () => { snapshot(); currentPage().fontPairId = fontSel.value; commit('all'); });

  bindRange('font-size', (v) => setBlockStyle('size', +v), 'font-size-out');
  bindRange('line-height', (v) => setBlockStyle('lineHeight', +v), 'line-height-out');
  bindRange('para-spacing', (v) => setBlockStyle('paraSpacing', +v), 'para-spacing-out');
  bindRange('text-width', (v) => setBlockStyle('width', +v), 'text-width-out');
  bindRange('text-opacity', (v) => setBlockStyle('opacity', v / 100), 'text-opacity-out');
  bindRange('text-rotation', (v) => setBlockStyle('rotation', +v), 'text-rotation-out');

  const toggles = [['fmt-bold', 'bold'], ['fmt-italic', 'italic'], ['fmt-underline', 'underline'], ['fmt-quote', 'quote'], ['fmt-dropcap', 'dropcap']];
  for (const [id, key] of toggles) {
    $(id).addEventListener('click', () => {
      const b = currentBlock(); if (!b) return;
      snapshot(); b.style[key] = !b.style[key]; commit('all');
    });
  }
  document.querySelectorAll('[data-align]').forEach((btn) =>
    btn.addEventListener('click', () => setBlockStyle('align', btn.dataset.align)));

  $('text-color').addEventListener('change', (e) => setBlockStyle('color', e.target.value));
  $('text-bg').addEventListener('change', (e) => setBlockStyle('bg', e.target.value));
  $('text-bg-clear').addEventListener('click', () => setBlockStyle('bg', null));

  // image controls
  $('btn-replace-image').addEventListener('click', () => { replaceMode = true; $('file-input').click(); });
  $('btn-remove-image').addEventListener('click', removeImage);
  bindRange('img-zoom', (v) => setTransform((t) => (t.zoom = v / 100)), 'img-zoom-out');
  bindRange('img-rotate', (v) => setTransform((t) => (t.rotation = +v)), 'img-rotate-out');
  $('img-fit').addEventListener('click', () => setTransform((t) => { t.mode = 'fit'; t.zoom = 1; t.x = 0; t.y = 0; }));
  $('img-fill').addEventListener('click', () => setTransform((t) => { t.mode = 'fill'; t.zoom = 1; t.x = 0; t.y = 0; }));
  $('img-center').addEventListener('click', () => setTransform((t) => { t.x = 0; t.y = 0; }));
  $('img-flip-h').addEventListener('click', () => setTransform((t) => (t.flipH = !t.flipH)));
  $('img-flip-v').addEventListener('click', () => setTransform((t) => (t.flipV = !t.flipV)));
  $('img-reset').addEventListener('click', () => setTransform((t) => Object.assign(t, { mode: 'fill', zoom: 1, x: 0, y: 0, rotation: 0, flipH: false, flipV: false })));

  // page controls
  const fmtSel = $('page-format');
  fmtSel.innerHTML = '';
  for (const f of PAGE_FORMATS) fmtSel.appendChild(h('option', { value: f.id }, f.label));
  fmtSel.addEventListener('change', () => { snapshot(); currentPage().formatId = fmtSel.value; commit('all'); });
  $('page-bg').addEventListener('change', (e) => { snapshot(); currentPage().bg = e.target.value; commit('all'); });
  bindRange('page-padding', (v) => { currentPage().padding = +v; commit('all'); }, 'page-padding-out', true);
  $('swap-layout').addEventListener('change', swapLayout);

  // layer controls
  $('layer-forward').addEventListener('click', () => moveBlockBySelected(1));
  $('layer-backward').addEventListener('click', () => moveBlockBySelected(-1));
  $('layer-lock').addEventListener('click', () => { const b = currentBlock(); if (!b) return; snapshot(); b.locked = !b.locked; commit('all'); });
  $('layer-hide').addEventListener('click', () => { const b = currentBlock(); if (!b) return; snapshot(); b.hidden = !b.hidden; commit('all'); });
  $('block-duplicate').addEventListener('click', () => {
    const page = currentPage(); const b = currentBlock(); if (!b) return;
    snapshot();
    const copy = JSON.parse(JSON.stringify(b));
    copy.id = uid();
    copy.pos = { ...copy.pos, x: Math.min(0.9, copy.pos.x + 0.04), y: Math.min(0.9, copy.pos.y + 0.04) };
    page.blocks.splice(page.blocks.indexOf(b) + 1, 0, copy);
    state.blockId = copy.id;
    commit('all');
  });
  $('block-delete').addEventListener('click', () => { const b = currentBlock(); if (b) deleteBlock(b.id); });
  document.querySelectorAll('[data-blockalign]').forEach((btn) =>
    btn.addEventListener('click', () => alignBlock(btn.dataset.blockalign)));

  // copy events bubbling from the canvas blocks
  document.addEventListener('pn-copy-block', (e) => {
    const b = currentPage().blocks.find((x) => x.id === e.detail.blockId);
    if (b) copyBlock(b);
  });
  document.addEventListener('pn-block-selected', () => { updateProps(); renderBlockList(); });

  // encouragement rotation
  rotateEncouragement();
  setInterval(rotateEncouragement, 40000);
}

let replaceMode = false;

function bindRange(id, apply, outId, skipSnapshot) {
  const el = $(id);
  const out = outId ? $(outId) : null;
  let snapped = false;
  el.addEventListener('input', () => {
    if (!snapped && !skipSnapshot) { snapshot(); snapped = true; setTimeout(() => (snapped = false), 2500); }
    if (out) out.textContent = el.value;
    apply(el.value);
  });
}

function setBlockStyle(key, value) {
  const b = currentBlock();
  if (!b) return;
  b.style[key] = value;
  commit('all');
}

function setTransform(fn) {
  const page = currentPage();
  if (!page || !page.image) return;
  if (!page.image.transform) page.image.transform = { mode: 'fill', zoom: 1, x: 0, y: 0, rotation: 0, flipH: false, flipV: false };
  fn(page.image.transform);
  commit('all');
}

function swapLayout() {
  const pairs = { 'image-left': 'image-right', 'image-right': 'image-left', 'image-top': 'image-bottom', 'image-bottom': 'image-top' };
  const page = currentPage();
  if (pairs[page.layoutId]) {
    snapshot();
    page.layoutId = pairs[page.layoutId];
    commit('all');
  } else {
    toast('This layout has no mirrored version.');
    $('swap-layout').checked = false;
  }
}

function moveBlockBySelected(dir) {
  const page = currentPage();
  const i = page.blocks.findIndex((b) => b.id === state.blockId);
  if (i < 0) return;
  moveBlock(i, dir);
}

function alignBlock(how) {
  const b = currentBlock();
  const page = currentPage();
  if (!b) return;
  const lay = ['overlay', 'float-card'].includes(page.layoutId);
  if (!lay) { setBlockStyle('align', how === 'hcenter' ? 'center' : how === 'left' || how === 'right' ? how : b.style.align); return; }
  snapshot();
  const pos = b.pos || (b.pos = { x: 0.08, y: 0.6, w: 0.45 });
  const w = pos.w || 0.45;
  if (how === 'left') pos.x = 0.04;
  if (how === 'hcenter') pos.x = (1 - w) / 2;
  if (how === 'right') pos.x = 1 - w - 0.04;
  if (how === 'top') pos.y = 0.05;
  if (how === 'vcenter') pos.y = 0.4;
  if (how === 'bottom') pos.y = 0.78;
  commit('all');
}

function refreshPrompt() {
  const box = $('prompt-box');
  if (!state.settings.prompts) { box.hidden = true; return; }
  const b = currentBlock();
  box.hidden = false;
  $('prompt-text').textContent = randomPrompt(b ? b.type : 'free');
  // fade prompts once real writing has begun
  box.style.opacity = b && (b.text || '').length > 40 ? 0.55 : 1;
}

function rotateEncouragement() {
  const el = $('encourage-line');
  el.textContent = state.settings.encouragement ? randomEncouragement() : '';
}

function updateProps() {
  const b = currentBlock();
  const page = currentPage();
  if (!page) return;

  if (b) {
    $('block-type').value = b.type;
    $('custom-type-row').hidden = b.type !== 'custom';
    $('custom-type').value = b.customLabel || '';
    const speaks = ['quote', 'interview', 'conversation'].includes(b.type);
    $('speaker-row').hidden = !speaks;
    if (speaks) {
      $('speaker-mode').value = b.speakerMode || '';
      $('speaker-name').value = b.speakerName || '';
      $('ethics-note').textContent = randomEthicsReminder();
    }
    $('font-size').value = b.style.size; $('font-size-out').textContent = b.style.size;
    $('line-height').value = b.style.lineHeight; $('line-height-out').textContent = b.style.lineHeight;
    $('para-spacing').value = b.style.paraSpacing; $('para-spacing-out').textContent = b.style.paraSpacing;
    $('text-width').value = b.style.width; $('text-width-out').textContent = b.style.width;
    $('text-opacity').value = Math.round((b.style.opacity ?? 1) * 100);
    $('text-opacity-out').textContent = Math.round((b.style.opacity ?? 1) * 100);
    $('text-rotation').value = b.style.rotation || 0; $('text-rotation-out').textContent = b.style.rotation || 0;
    $('fmt-bold').setAttribute('aria-pressed', !!b.style.bold);
    $('fmt-italic').setAttribute('aria-pressed', !!b.style.italic);
    $('fmt-underline').setAttribute('aria-pressed', !!b.style.underline);
    $('fmt-quote').setAttribute('aria-pressed', !!b.style.quote);
    $('fmt-dropcap').setAttribute('aria-pressed', !!b.style.dropcap);
    document.querySelectorAll('[data-align]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.align === (b.style.align || 'left')));
    if (b.style.color) $('text-color').value = b.style.color;
    $('layer-lock').setAttribute('aria-pressed', !!b.locked);
    $('layer-lock').textContent = b.locked ? 'Unlock' : 'Lock';
    $('layer-hide').setAttribute('aria-pressed', !!b.hidden);
    $('layer-hide').textContent = b.hidden ? 'Show' : 'Hide';
  }

  const tpl = templateById(page.templateId);
  $('font-pair').value = page.fontPairId || tpl.font;
  $('page-format').value = page.formatId;
  $('page-bg').value = page.bg || tpl.bg;
  $('page-padding').value = page.padding != null ? page.padding : tpl.padding;
  $('page-padding-out').textContent = $('page-padding').value;

  const t = page.image && page.image.transform;
  $('img-zoom').value = t ? Math.round((t.zoom || 1) * 100) : 100;
  $('img-zoom-out').textContent = $('img-zoom').value;
  $('img-rotate').value = t ? t.rotation || 0 : 0;
  $('img-rotate-out').textContent = $('img-rotate').value;

  refreshPrompt();
}

function updateStats() {
  const b = currentBlock();
  const text = b ? b.text || '' : '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const paras = text.trim() ? text.split(/\n{2,}|\n/).filter((x) => x.trim()).length : 0;
  $('stat-words').textContent = `${words} word${words === 1 ? '' : 's'}`;
  $('stat-chars').textContent = `${text.length} characters`;
  $('stat-paras').textContent = `${paras} paragraph${paras === 1 ? '' : 's'}`;

  if (b) {
    if (/[.!?…]\s|[.!?…]$/.test(text) && text.length > 12) maybeMilestone('first-sentence');
    if (words >= 50) maybeMilestone('words-50');
    if (words >= 100) maybeMilestone('words-100');
    if (words >= 3 && b.type === 'quote') maybeMilestone('quote-added');
    if (words >= 3 && b.type === 'interview') maybeMilestone('quote-added');
    if (words >= 3 && b.type === 'observation') maybeMilestone('observation-added');
  }
  const box = $('prompt-box');
  if (box && !box.hidden) box.style.opacity = text.length > 40 ? 0.55 : 1;
}

function maybeMilestone(id) {
  if (!state.settings.encouragement) return;
  if (setMilestone(id)) {
    const m = MILESTONES.find((x) => x.id === id);
    if (m) toast(`✨ ${m.label} — keep going, gently.`, 'ok');
    renderMilestones();
  }
}

function renderMilestones() {
  const el = $('milestones');
  if (!state.settings.encouragement) { el.innerHTML = ''; return; }
  const done = getMilestones();
  el.innerHTML = '';
  for (const m of MILESTONES) {
    el.appendChild(h('span', { class: `milestone${done[m.id] ? ' done' : ''}` }, m.label));
  }
}

async function updateImageInfo() {
  const dl = $('img-info');
  const page = currentPage();
  dl.innerHTML = '';
  if (!page || !page.image) {
    dl.appendChild(h('dt', {}, 'No photograph yet'));
    dl.appendChild(h('dd', {}, '—'));
    return;
  }
  const img = page.image;
  const rows = [
    ['Filename', img.name],
    ['Dimensions', `${img.width} × ${img.height}px`],
    ['Aspect ratio', (img.width / img.height).toFixed(2)],
    ['File size', `${(img.size / 1024).toFixed(0)} KB`],
  ];
  const exif = img.exif || {};
  if (exif.dateTaken) rows.push(['Captured', exif.dateTaken]);
  if (exif.camera) rows.push(['Camera', exif.camera]);
  if (exif.lens) rows.push(['Lens', exif.lens]);
  if (exif.iso) rows.push(['ISO', exif.iso]);
  if (exif.aperture) rows.push(['Aperture', exif.aperture]);
  if (exif.shutter) rows.push(['Shutter', exif.shutter]);
  if (exif.focalLength) rows.push(['Focal length', exif.focalLength]);
  for (const [k, v] of rows) {
    dl.appendChild(h('dt', {}, k));
    dl.appendChild(h('dd', {}, String(v)));
  }
}

// ============================================================ image import

function wireImport() {
  $('file-input').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    await importFiles(files);
  });

  const stage = $('stage');
  let dragDepth = 0;
  document.addEventListener('dragover', (e) => {
    if ([...e.dataTransfer.types].includes('Files')) e.preventDefault();
  });
  document.addEventListener('dragenter', (e) => {
    if (![...e.dataTransfer.types].includes('Files')) return;
    dragDepth++;
    $('drop-hint').hidden = false;
  });
  document.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) $('drop-hint').hidden = true;
  });
  document.addEventListener('drop', async (e) => {
    dragDepth = 0;
    $('drop-hint').hidden = true;
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    await importFiles([...e.dataTransfer.files]);
  });

  document.addEventListener('paste', async (e) => {
    if (e.target.closest('[contenteditable], input, textarea')) return;
    const items = [...(e.clipboardData || {}).items || []].filter((i) => i.type.startsWith('image/'));
    if (!items.length) return;
    e.preventDefault();
    await importFiles(items.map((i) => i.getAsFile()).filter(Boolean));
  });
}

const OK_TYPES = /^image\/(jpeg|png|webp|heic|heif|tiff)$/i;
const OK_EXT = /\.(jpe?g|png|webp|heic|heif|tiff?)$/i;

async function importFiles(files) {
  const images = files.filter((f) => f && (OK_TYPES.test(f.type) || OK_EXT.test(f.name || '')));
  if (!images.length) {
    toast('Please choose a JPG, PNG, WebP, HEIC or TIFF image.');
    return;
  }
  let imported = 0;
  for (const file of images) {
    try {
      const record = await ingestImage(file);
      const page = currentPage();
      if (replaceMode || !page.image) {
        snapshot();
        if (page.image) { releaseImageURL(page.image.blobId); evictImageCache(page.image.blobId); }
        page.image = record;
        replaceMode = false;
      } else {
        snapshot();
        const p = newPage({ image: record });
        state.project.pages.splice(state.pageIndex + 1, 0, p);
        state.pageIndex++;
        state.blockId = p.blocks[0].id;
      }
      imported++;
      commit('all');
    } catch (err) {
      console.error(err);
      if (/heic|heif/i.test(file.type + file.name)) {
        toast('This browser cannot decode HEIC photos. Please convert to JPG first (or use Safari).');
      } else {
        toast(`Could not import ${file.name || 'that image'}.`);
      }
    }
  }
  if (imported) {
    toast(`${imported} photo${imported === 1 ? '' : 's'} imported — stored only on this device.`, 'ok');
    await db.garbageCollectImages(await db.listProjects());
  }
}

async function ingestImage(file) {
  // Decode to confirm the browser can display it; convert exotic formats
  // (HEIC/TIFF, where the browser supports decoding them) to JPEG.
  const decoded = await decodeImage(file);
  let storeBlob = file;
  let type = file.type || 'image/jpeg';
  if (!/^image\/(jpeg|png|webp)$/i.test(type)) {
    const canvas = document.createElement('canvas');
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    canvas.getContext('2d').drawImage(decoded.source, 0, 0);
    storeBlob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.95));
    type = 'image/jpeg';
  }
  const exif = await readExif(file);
  const blobId = uid();
  await db.saveImage(blobId, storeBlob);
  return {
    blobId,
    name: file.name || 'pasted-image.jpg',
    size: storeBlob.size,
    width: decoded.width,
    height: decoded.height,
    type,
    exif,
    transform: { mode: 'fill', zoom: 1, x: 0, y: 0, rotation: 0, flipH: false, flipV: false },
  };
}

async function decodeImage(file) {
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(file);
      return { width: bmp.width, height: bmp.height, source: bmp };
    } catch { /* fall through to <img> decode */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight, source: img });
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode failed')); };
    img.src = url;
  });
}

function removeImage() {
  const page = currentPage();
  if (!page.image) return toast('There is no photograph on this page.');
  openModal('Remove photograph?', (body) => body.append(
    h('p', {}, 'The photograph will be removed from this page. Your writing stays.'),
    h('div', { class: 'modal-actions' },
      h('button', { class: 'primary', style: 'background:var(--danger)', onclick: async () => {
        closeModal();
        snapshot();
        releaseImageURL(page.image.blobId);
        evictImageCache(page.image.blobId);
        page.image = null;
        commit('all');
        await db.garbageCollectImages(await db.listProjects());
        toast('Photograph removed.');
      } }, 'Remove photo'),
      h('button', { class: 'mini-btn', onclick: closeModal }, 'Cancel')),
  ));
}

// ============================================================ stage

function wireStage() {
  $('stage-zoom-in').addEventListener('click', () => {
    state.stageZoom = state.stageZoom === 'fit' ? 1.15 : Math.min(2.5, state.stageZoom * 1.15);
    updateStageZoomLabel();
    renderPage();
  });
  $('stage-zoom-out').addEventListener('click', () => {
    if (state.stageZoom === 'fit') return;
    state.stageZoom = state.stageZoom / 1.15;
    if (state.stageZoom <= 0.9) state.stageZoom = 'fit';
    updateStageZoomLabel();
    renderPage();
  });
  updateStageZoomLabel();

  // click empty stage to deselect nothing — keep focus sane on touch
  $('stage').addEventListener('pointerdown', (e) => {
    if (e.target === $('stage') || e.target === $('page-shell')) {
      document.querySelectorAll('.text-block.selected').forEach((n) => n.classList.remove('selected'));
    }
  });
}

function updateStageZoomLabel() {
  $('stage-zoom-label').textContent = state.stageZoom === 'fit' ? 'Fit' : `${Math.round(state.stageZoom * 100)}%`;
}

// ============================================================ mobile

function wireMobileTabs() {
  document.querySelectorAll('.m-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.m-tab').forEach((t) => t.classList.toggle('active', t === tab));
      const view = tab.dataset.mtab;
      if (view === 'preview') { openPreview(); return; }
      if (view === 'export') { openExportModal(); return; }
      document.body.dataset.mview = view;
      renderPage();
      if (view === 'write') {
        const first = document.querySelector('.block-text');
        if (first) first.focus();
      }
    });
  });
  // keep the active text block visible above the on-screen keyboard
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      const sel = document.querySelector('.text-block.selected .block-text');
      if (sel && document.activeElement === sel) sel.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }
}

// ============================================================ keyboard

function wireKeyboard() {
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const inEditor = e.target.closest('[contenteditable]');
    if (e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveNow().then(() => toast('Saved.', 'ok'));
    } else if (e.key.toLowerCase() === 'z' && !inEditor) {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
    } else if (e.key.toLowerCase() === 'y' && !inEditor) {
      e.preventDefault();
      redo();
    } else if (e.altKey && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      createNewProject();
    }
  });
  window.addEventListener('beforeunload', () => { if (state.dirty) saveNow(); });
}

// ============================================================ PWA

function wireNetworkStatus() {
  const banner = $('offline-banner');
  const update = () => { banner.hidden = navigator.onLine; };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

let deferredInstall = null;

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('service-worker.js').then((reg) => {
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          $('update-banner').hidden = false;
        }
      });
    });
  }).catch((err) => console.warn('Service worker registration failed:', err));

  $('btn-refresh-app').addEventListener('click', () => location.reload());

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e;
    // gentle, single install hint in the footer area
    const btn = h('button', { class: 'link-btn', onclick: async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      await deferredInstall.userChoice;
      deferredInstall = null;
      btn.remove();
    } }, 'Install app');
    document.querySelector('.app-footer').insertBefore(btn, $('btn-support'));
  });
}

// go
boot();
