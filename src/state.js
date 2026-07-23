// PhotoNotes — application state, project model, undo/redo and autosave.

import { db } from '../storage/db.js';

export const state = {
  project: null,
  pageIndex: 0,
  blockId: null, // selected block
  stageZoom: 'fit', // 'fit' or number
  dirty: false,
  settings: loadSettings(),
  undoStack: [],
  redoStack: [],
  listeners: new Set(),
};

export function uid() {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

// ---------------- factories ----------------

export function newBlock(type = 'reflection', overrides = {}) {
  return {
    id: uid(),
    type,
    customLabel: '',
    speakerMode: '',
    speakerName: '',
    text: '',
    style: {
      size: 17, lineHeight: 1.6, paraSpacing: 0.8, align: 'left',
      color: null, bg: null, opacity: 1, rotation: 0, width: 100,
      bold: false, italic: false, underline: false, quote: false, dropcap: false,
    },
    pos: { x: 0.08, y: 0.6, w: 0.45 },
    hidden: false,
    locked: false,
    ...overrides,
  };
}

export function newPage(overrides = {}) {
  const now = Date.now();
  return {
    id: uid(),
    image: null,
    layoutId: 'image-left',
    templateId: 'blank',
    formatId: 'landscape',
    bg: null,
    fontPairId: null,
    padding: null,
    blocks: [newBlock('reflection')],
    created: now,
    updated: now,
    ...overrides,
  };
}

export function newProject(title = 'Untitled Project') {
  const now = Date.now();
  return {
    id: uid(),
    title,
    created: now,
    updated: now,
    settings: { footerCredit: true },
    pages: [newPage()],
  };
}

// ---------------- selectors ----------------

export const currentPage = () => state.project ? state.project.pages[state.pageIndex] || null : null;
export const currentBlock = () => {
  const p = currentPage();
  if (!p) return null;
  return p.blocks.find((b) => b.id === state.blockId) || p.blocks[0] || null;
};

// ---------------- change notification ----------------

export function subscribe(fn) {
  state.listeners.add(fn);
  return () => state.listeners.delete(fn);
}

export function notify(scope = 'all') {
  for (const fn of state.listeners) fn(scope);
}

// ---------------- undo / redo ----------------

let lastSnapshot = null;

export function snapshot() {
  if (!state.project) return;
  const json = JSON.stringify(state.project);
  if (json === lastSnapshot) return;
  state.undoStack.push(lastSnapshot || json);
  lastSnapshot = json;
  if (state.undoStack.length > 60) state.undoStack.shift();
  state.redoStack.length = 0;
}

export function commit(scope = 'all') {
  if (!state.project) return;
  state.project.updated = Date.now();
  const page = currentPage();
  if (page) page.updated = Date.now();
  lastSnapshot = JSON.stringify(state.project);
  state.dirty = true;
  scheduleAutosave();
  notify(scope);
}

export function undo() {
  if (!state.undoStack.length) return false;
  state.redoStack.push(JSON.stringify(state.project));
  const json = state.undoStack.pop();
  state.project = JSON.parse(json);
  lastSnapshot = json;
  clampSelection();
  state.dirty = true;
  scheduleAutosave();
  notify('all');
  return true;
}

export function redo() {
  if (!state.redoStack.length) return false;
  state.undoStack.push(JSON.stringify(state.project));
  const json = state.redoStack.pop();
  state.project = JSON.parse(json);
  lastSnapshot = json;
  clampSelection();
  state.dirty = true;
  scheduleAutosave();
  notify('all');
  return true;
}

function clampSelection() {
  state.pageIndex = Math.max(0, Math.min(state.pageIndex, state.project.pages.length - 1));
  const p = currentPage();
  if (p && !p.blocks.some((b) => b.id === state.blockId)) {
    state.blockId = p.blocks[0] ? p.blocks[0].id : null;
  }
}

// ---------------- persistence ----------------

let autosaveTimer = null;
let statusCb = null;

export function onSaveStatus(fn) { statusCb = fn; }

export function scheduleAutosave() {
  if (statusCb) statusCb('saving');
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(saveNow, 900);
}

export async function saveNow() {
  clearTimeout(autosaveTimer);
  if (!state.project) return;
  try {
    await db.saveProject(JSON.parse(JSON.stringify(state.project)));
    localStorage.setItem('photonotes-last-project', state.project.id);
    state.dirty = false;
    if (statusCb) statusCb('saved');
  } catch (err) {
    console.error('Save failed', err);
    if (statusCb) statusCb('error');
  }
}

export async function loadProject(id) {
  const project = await db.getProject(id);
  if (!project) return false;
  state.project = project;
  state.pageIndex = 0;
  state.blockId = project.pages[0] && project.pages[0].blocks[0] ? project.pages[0].blocks[0].id : null;
  state.undoStack.length = 0;
  state.redoStack.length = 0;
  lastSnapshot = JSON.stringify(project);
  localStorage.setItem('photonotes-last-project', id);
  notify('all');
  return true;
}

export function useProject(project) {
  state.project = project;
  state.pageIndex = 0;
  state.blockId = project.pages[0] && project.pages[0].blocks[0] ? project.pages[0].blocks[0].id : null;
  state.undoStack.length = 0;
  state.redoStack.length = 0;
  lastSnapshot = JSON.stringify(project);
  scheduleAutosave();
  notify('all');
}

// ---------------- settings ----------------

function loadSettings() {
  const defaults = {
    theme: 'system', // 'light' | 'dark' | 'system'
    reducedTransparency: false,
    reducedMotion: false,
    highContrast: false,
    uiScale: 1,
    encouragement: true,
    prompts: true,
  };
  try {
    return { ...defaults, ...(JSON.parse(localStorage.getItem('photonotes-settings')) || {}) };
  } catch {
    return defaults;
  }
}

export function saveSettings() {
  localStorage.setItem('photonotes-settings', JSON.stringify(state.settings));
  applySettings();
}

export function applySettings() {
  const s = state.settings;
  const root = document.body;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = s.theme === 'system' ? (prefersDark ? 'dark' : 'light') : s.theme;
  root.dataset.theme = s.theme;
  root.dataset.resolvedTheme = resolved;
  root.dataset.reducedTransparency = s.reducedTransparency;
  root.dataset.reducedMotion = s.reducedMotion;
  root.dataset.highContrast = s.highContrast;
  document.documentElement.style.setProperty('--ui-scale', s.uiScale);
}

// milestones stored per-device, not per project (no grading, just gentle nudges)
export function getMilestones() {
  try { return JSON.parse(localStorage.getItem('photonotes-milestones')) || {}; } catch { return {}; }
}
export function setMilestone(id) {
  const m = getMilestones();
  if (m[id]) return false;
  m[id] = Date.now();
  localStorage.setItem('photonotes-milestones', JSON.stringify(m));
  return true;
}
