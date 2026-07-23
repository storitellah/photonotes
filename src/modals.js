// PhotoNotes — modal dialogs: export, support, feedback, settings,
// help, privacy, workshop mode, and find & replace.

import { state, currentPage, currentBlock, saveSettings, snapshot, commit } from './state.js';
import { openModal, closeModal, toast, h } from './ui.js';
import { db } from '../storage/db.js';
import {
  exportPageImage, exportPdf, projectPlainText, pagePlainText, blockPlainText,
  projectMarkdown, projectCSV, projectBackupJSON, makeZip, download,
  projectFilename, pageTextFilename, slug, upscaleWarning, renderPageToCanvas,
} from './export.js';

export const APP_VERSION = '1.0.0';

// ============================================================ EXPORT

export function openExportModal() {
  const project = state.project;
  if (!project) return;

  openModal('Export', (body) => {
    let mode = 'image';
    let opts = {
      format: 'jpg', sizeId: 'print', quality: 0.92, credit: !!project.settings.footerCredit,
      scope: 'page', textFormat: 'txt', textScope: 'page', includeMeta: true,
    };

    const SIZES = [
      { id: 'print', label: 'Print · 300 DPI (full size)', width: null },
      { id: 'full', label: 'Full resolution', width: null },
      { id: 'web', label: 'Web quality (1600px)', width: 1600 },
      { id: 'social', label: 'Social media (2160px)', width: 2160 },
      { id: 'custom', label: 'Custom width…', width: 2000 },
    ];

    const tabs = h('div', { class: 'modal-grid', role: 'tablist' });
    const paneWrap = h('div', {});
    const modes = [
      ['image', 'Image', 'JPG or PNG of photo + writing'],
      ['pdf', 'PDF', 'Single or multi-page document'],
      ['text', 'Text only', 'TXT, Markdown, CSV'],
      ['backup', 'Backup', 'Full project file'],
    ];
    for (const [id, label, sub] of modes) {
      const b = h('button', {
        class: `modal-choice${id === mode ? ' selected' : ''}`, role: 'tab',
        onclick: () => { mode = id; [...tabs.children].forEach((c, i) => c.classList.toggle('selected', modes[i][0] === id)); renderPane(); },
      }, label, h('small', {}, sub));
      tabs.appendChild(b);
    }
    body.appendChild(tabs);
    body.appendChild(paneWrap);

    function renderPane() {
      paneWrap.innerHTML = '';
      if (mode === 'image') renderImagePane();
      else if (mode === 'pdf') renderPdfPane();
      else if (mode === 'text') renderTextPane();
      else renderBackupPane();
    }

    function scopeRow(onChange) {
      return h('div', { class: 'modal-row' },
        h('label', {}, 'Pages'),
        h('select', {
          onchange: (e) => { opts.scope = e.target.value; onChange && onChange(); },
        },
          h('option', { value: 'page', selected: opts.scope === 'page' ? '' : null }, `Current page (${state.pageIndex + 1})`),
          h('option', { value: 'all', selected: opts.scope === 'all' ? '' : null }, `All pages (${project.pages.length})`),
        ));
    }

    function widthFor(page) {
      const s = SIZES.find((x) => x.id === opts.sizeId);
      if (!s) return null;
      if (s.id === 'custom') return s.width;
      return s.width; // null = native page format size (print/full)
    }

    async function preview(page) {
      const wrap = h('div', { class: 'export-preview-wrap' });
      const canvas = await renderPageToCanvas(project, page, { width: 640, includeCredit: opts.credit });
      wrap.appendChild(canvas);
      return wrap;
    }

    function renderImagePane() {
      const page = currentPage();
      const warn = upscaleWarning(page, 2480)
        ? h('p', { class: 'ethics-note' }, '⚠ This photograph is smaller than the export size — it may look soft when printed large.')
        : null;
      const customRow = h('div', { class: 'modal-row', style: opts.sizeId === 'custom' ? '' : 'display:none' },
        h('label', {}, 'Custom width (px)'),
        h('input', { type: 'number', min: 400, max: 8000, value: 2000, onchange: (e) => { SIZES[4].width = Math.max(400, Math.min(8000, +e.target.value || 2000)); } }));
      const qualOut = h('span', {}, '92%');
      paneWrap.append(
        scopeRow(),
        h('div', { class: 'modal-row' }, h('label', {}, 'Format'),
          h('select', { onchange: (e) => (opts.format = e.target.value) },
            h('option', { value: 'jpg' }, 'JPG (high quality)'),
            h('option', { value: 'png' }, 'PNG (lossless / transparency)'))),
        h('div', { class: 'modal-row' }, h('label', {}, 'Size'),
          h('select', { onchange: (e) => { opts.sizeId = e.target.value; customRow.style.display = opts.sizeId === 'custom' ? '' : 'none'; } },
            ...SIZES.map((s) => h('option', { value: s.id }, s.label)))),
        customRow,
        h('div', { class: 'modal-row' }, h('label', {}, 'JPG quality'), h('input', {
          type: 'range', min: 50, max: 100, value: 92,
          oninput: (e) => { opts.quality = e.target.value / 100; qualOut.textContent = `${e.target.value}%`; },
        }), qualOut),
        h('label', { class: 'check-row' }, h('input', {
          type: 'checkbox', checked: opts.credit ? '' : null,
          onchange: (e) => (opts.credit = e.target.checked),
        }), ' Include “Made with love ❤️ by Storitellah”'),
        warn,
        h('div', { class: 'modal-actions' },
          h('button', { class: 'primary', onclick: doImageExport }, 'Export image'),
          h('button', { class: 'mini-btn', onclick: async () => {
            const p = await preview(currentPage());
            const old = paneWrap.querySelector('.export-preview-wrap');
            if (old) old.remove();
            paneWrap.appendChild(p);
          } }, 'Preview')),
      );
    }

    async function doImageExport() {
      try {
        toast('Rendering…');
        const width = widthFor();
        const pages = opts.scope === 'all' ? project.pages : [currentPage()];
        if (pages.length === 1) {
          const blob = await exportPageImage(project, pages[0], { format: opts.format, width, quality: opts.quality, includeCredit: opts.credit });
          download(blob, `${slug(project.title)}_Photo-${String(state.pageIndex + 1).padStart(3, '0')}.${opts.format}`);
        } else {
          const files = [];
          for (let i = 0; i < pages.length; i++) {
            const blob = await exportPageImage(project, pages[i], { format: opts.format, width, quality: opts.quality, includeCredit: opts.credit });
            files.push({ name: `${slug(project.title)}_Photo-${String(i + 1).padStart(3, '0')}.${opts.format}`, data: new Uint8Array(await blob.arrayBuffer()) });
          }
          download(makeZip(files), projectFilename(project, 'zip'));
        }
        toast('Export ready — check your downloads.', 'ok');
        closeModal();
      } catch (err) {
        console.error(err);
        toast('Export failed. Please try a smaller size.');
      }
    }

    function renderPdfPane() {
      paneWrap.append(
        scopeRow(),
        h('div', { class: 'modal-row' }, h('label', {}, 'Resolution'),
          h('select', { onchange: (e) => (opts.pdfWidth = +e.target.value) },
            h('option', { value: 2480 }, 'Print quality (A4 · 300 DPI)'),
            h('option', { value: 1600 }, 'Screen quality'))),
        h('label', { class: 'check-row' }, h('input', {
          type: 'checkbox', checked: opts.credit ? '' : null,
          onchange: (e) => (opts.credit = e.target.checked),
        }), ' Include “Made with love ❤️ by Storitellah”'),
        h('div', { class: 'modal-actions' },
          h('button', { class: 'primary', onclick: async () => {
            try {
              toast('Building PDF…');
              const pages = opts.scope === 'all' ? project.pages : [currentPage()];
              const blob = await exportPdf(project, pages, { width: opts.pdfWidth || 2480, quality: opts.quality, includeCredit: opts.credit });
              download(blob, projectFilename(project, 'pdf'));
              toast('PDF ready.', 'ok');
              closeModal();
            } catch (err) { console.error(err); toast('PDF export failed.'); }
          } }, 'Export PDF')),
      );
    }

    function renderTextPane() {
      paneWrap.append(
        h('div', { class: 'modal-row' }, h('label', {}, 'What to export'),
          h('select', { onchange: (e) => (opts.textScope = e.target.value) },
            h('option', { value: 'block' }, 'Selected text block'),
            h('option', { value: 'page', selected: '' }, 'All writing on this page'),
            h('option', { value: 'project' }, 'All writing in the project'),
            h('option', { value: 'zip' }, 'One TXT per page (ZIP)'),
            h('option', { value: 'blocks-zip' }, 'One TXT per block (ZIP)'))),
        h('div', { class: 'modal-row' }, h('label', {}, 'Format'),
          h('select', { onchange: (e) => (opts.textFormat = e.target.value) },
            h('option', { value: 'txt' }, 'Plain text (.txt)'),
            h('option', { value: 'md' }, 'Markdown (.md)'),
            h('option', { value: 'csv' }, 'CSV spreadsheet (.csv)'),
            h('option', { value: 'json' }, 'JSON (.json)'))),
        h('label', { class: 'check-row' }, h('input', {
          type: 'checkbox', checked: '', onchange: (e) => (opts.includeMeta = e.target.checked),
        }), ' Include note types, filenames and dates'),
        h('div', { class: 'modal-actions' },
          h('button', { class: 'primary', onclick: doTextExport }, 'Export text')),
      );
    }

    function doTextExport() {
      const im = { includeMeta: opts.includeMeta };
      const page = currentPage();
      try {
        if (opts.textFormat === 'csv') {
          download(new Blob([projectCSV(project)], { type: 'text/csv' }), projectFilename(project, 'csv'));
        } else if (opts.textFormat === 'json') {
          const data = JSON.stringify({ title: project.title, pages: project.pages.map((p, i) => ({ photo: p.image ? p.image.name : null, number: i + 1, blocks: p.blocks.map((b) => ({ type: b.type, text: b.text, speaker: b.speakerName || null })) })) }, null, 2);
          download(new Blob([data], { type: 'application/json' }), projectFilename(project, 'json'));
        } else if (opts.textScope === 'zip' || opts.textScope === 'blocks-zip') {
          const files = [];
          project.pages.forEach((p, i) => {
            if (opts.textScope === 'zip') {
              const txt = opts.textFormat === 'md' ? projectMarkdown({ ...project, pages: [p] }, im) : pagePlainText(project, p, i, im);
              files.push({ name: pageTextFilename(project, i, null).replace(/\.txt$/, opts.textFormat === 'md' ? '.md' : '.txt'), data: txt });
            } else {
              p.blocks.filter((b) => (b.text || '').trim()).forEach((b) => {
                files.push({ name: pageTextFilename(project, i, b), data: blockPlainText(b, im) });
              });
            }
          });
          if (!files.length) return toast('There is no writing to export yet.');
          download(makeZip(files), projectFilename(project, 'zip'));
        } else {
          let text, name;
          const ext = opts.textFormat === 'md' ? 'md' : 'txt';
          if (opts.textScope === 'block') {
            const b = currentBlock();
            if (!b || !(b.text || '').trim()) return toast('The selected block is empty.');
            text = blockPlainText(b, im);
            name = pageTextFilename(project, state.pageIndex, b);
          } else if (opts.textScope === 'page') {
            text = opts.textFormat === 'md' ? projectMarkdown({ ...project, pages: [page] }, im) : pagePlainText(project, page, state.pageIndex, im);
            name = pageTextFilename(project, state.pageIndex, null).replace(/\.txt$/, `.${ext}`);
          } else {
            text = opts.textFormat === 'md' ? projectMarkdown(project, im) : projectPlainText(project, im);
            name = projectFilename(project, ext);
          }
          download(new Blob([text], { type: 'text/plain' }), name);
        }
        toast('Text export ready.', 'ok');
        closeModal();
      } catch (err) { console.error(err); toast('Text export failed.'); }
    }

    function renderBackupPane() {
      paneWrap.append(
        h('p', {}, 'A backup contains your whole project — photographs, writing, layouts and templates — in one file you can keep anywhere and import later.'),
        h('div', { class: 'modal-actions' },
          h('button', { class: 'primary', onclick: async () => {
            try {
              toast('Preparing backup…');
              const json = await projectBackupJSON(project);
              download(new Blob([json], { type: 'application/json' }), projectFilename(project, 'photonotes.json'));
              toast('Backup saved.', 'ok');
              closeModal();
            } catch (err) { console.error(err); toast('Backup failed.'); }
          } }, 'Export project backup'),
          h('button', { class: 'mini-btn', onclick: () => { closeModal(); document.getElementById('backup-input').click(); } }, 'Import a backup…')),
      );
    }

    renderPane();
  });
}

// ============================================================ SUPPORT

export function openSupportModal() {
  openModal('Support PhotoNotes', `
    <p>PhotoNotes is free, private, and made with love. If it helps you or your students, you can support its development — but nothing is ever locked behind a donation.</p>
    <ul>
      <li><a href="https://patreon.com/kiberastories" target="_blank" rel="noopener">Patreon — patreon.com/kiberastories</a></li>
      <li><a href="https://ko-fi.com/kiberastories" target="_blank" rel="noopener">Ko-fi — ko-fi.com/kiberastories</a></li>
      <li>M-Pesa: <strong>+254 711 254 986</strong></li>
    </ul>
    <p>Thank you for keeping community storytelling alive. ❤️</p>
    <p><a href="https://storitellah.com" target="_blank" rel="noopener">storitellah.com</a></p>
  `);
}

// ============================================================ FEEDBACK

function deviceInfo() {
  const ua = navigator.userAgent;
  const platform = navigator.userAgentData?.platform || navigator.platform || 'Unknown';
  return { ua, platform };
}

function mailto(subject, bodyLines) {
  const body = encodeURIComponent(bodyLines.join('\n'));
  return `mailto:hello@storitellah.com?subject=${encodeURIComponent(subject)}&body=${body}`;
}

export function openFeedbackModal() {
  const { ua, platform } = deviceInfo();
  const common = [
    '', '', '---',
    `App version: PhotoNotes ${APP_VERSION}`,
    `Device / OS: ${platform}`,
    `Browser: ${ua}`,
    '(No photographs or writing are attached. Attach files yourself only if you choose to.)',
  ];
  const bug = mailto('PhotoNotes Bug Report', [
    'Short description of the problem:', '…', '',
    'Steps to reproduce:', '1. …', '2. …', '3. …', ...common,
  ]);
  const feature = mailto('PhotoNotes Recommendation', [
    'My recommendation or feature idea:', '…', ...common,
  ]);
  const general = mailto('PhotoNotes Feedback', ['My feedback:', '…', ...common]);

  openModal('Feedback', (body) => {
    body.append(
      h('p', {}, 'Found something broken, or have an idea? Email goes straight to a human at hello@storitellah.com. Your photographs and writing are never attached automatically.'),
      h('div', { class: 'modal-actions' },
        h('a', { class: 'primary', href: bug, style: 'text-decoration:none' }, '🐞 Report a Bug'),
        h('a', { class: 'primary', href: feature, style: 'text-decoration:none' }, '💡 Recommend a Feature'),
        h('a', { class: 'primary', href: general, style: 'text-decoration:none' }, '✉️ Send Feedback')),
    );
  });
}

// ============================================================ SETTINGS

export function openSettingsModal() {
  openModal('Settings', (body) => {
    const s = state.settings;
    const themeRow = h('div', { class: 'modal-row' }, h('label', {}, 'Theme'),
      h('select', { onchange: (e) => { s.theme = e.target.value; saveSettings(); } },
        h('option', { value: 'system', selected: s.theme === 'system' ? '' : null }, 'System'),
        h('option', { value: 'light', selected: s.theme === 'light' ? '' : null }, 'Liquid Glass Light'),
        h('option', { value: 'dark', selected: s.theme === 'dark' ? '' : null }, 'Liquid Glass Dark')));
    const check = (label, key) => h('label', { class: 'check-row' },
      h('input', { type: 'checkbox', checked: s[key] ? '' : null, onchange: (e) => { s[key] = e.target.checked; saveSettings(); } }), ` ${label}`);
    const scaleOut = h('span', {}, `${Math.round(s.uiScale * 100)}%`);

    body.append(
      themeRow,
      check('Reduced transparency', 'reducedTransparency'),
      check('Reduced motion', 'reducedMotion'),
      check('High contrast', 'highContrast'),
      h('div', { class: 'modal-row' }, h('label', {}, 'Interface text size'),
        h('input', { type: 'range', min: 85, max: 130, value: s.uiScale * 100, oninput: (e) => { s.uiScale = e.target.value / 100; scaleOut.textContent = `${e.target.value}%`; saveSettings(); } }), scaleOut),
      h('h3', {}, 'Writing'),
      check('Show gentle encouragement', 'encouragement'),
      check('Show writing prompts', 'prompts'),
      h('h3', {}, 'Your data'),
      h('p', { id: 'storage-info' }, 'Calculating local storage use…'),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'mini-btn', onclick: () => { closeModal(); openPrivacyModal(); } }, 'Privacy explanation'),
        h('button', { class: 'mini-btn danger', onclick: confirmWipe }, 'Delete all local data…')),
    );

    db.storageEstimate().then((est) => {
      const el = document.getElementById('storage-info');
      if (!el) return;
      if (est && est.usage != null) {
        el.textContent = `PhotoNotes data lives only in this browser. Currently using about ${(est.usage / 1048576).toFixed(1)} MB of local storage.`;
      } else {
        el.textContent = 'PhotoNotes data lives only in this browser on this device.';
      }
    });
  });
}

function confirmWipe() {
  openModal('Delete all local data', (body) => {
    body.append(
      h('p', {}, 'This permanently deletes every project, photograph and note stored by PhotoNotes on this device. It cannot be undone.'),
      h('p', {}, 'If anything matters to you, export a project backup first.'),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'primary', style: 'background:var(--danger)', onclick: async () => {
          await db.wipeAll();
          location.reload();
        } }, 'Delete everything'),
        h('button', { class: 'mini-btn', onclick: closeModal }, 'Cancel')),
    );
  });
}

// ============================================================ PRIVACY

export function openPrivacyModal() {
  openModal('Privacy', `
    <p><strong>Everything stays on your device.</strong> PhotoNotes is local-first by design.</p>
    <ul>
      <li>No account, no sign-in, no internet required.</li>
      <li>Photographs and writing are stored only in this browser (IndexedDB) and never uploaded.</li>
      <li>No analytics, no trackers, no advertising, no social-media SDKs.</li>
      <li>No facial recognition and no AI analysis of your images or words.</li>
      <li>Bug-report emails never include your photographs or writing — you choose what to attach.</li>
    </ul>
    <p>Because data lives in this browser: clearing browser data deletes your projects. Export a backup for anything precious.</p>
    <p>Full policy: see <code>PRIVACY.md</code> in the project, or <a href="https://storitellah.com" target="_blank" rel="noopener">storitellah.com</a>.</p>
  `);
}

// ============================================================ HELP

export function openHelpModal() {
  openModal('Help', `
    <h3>Getting started</h3>
    <ol>
      <li>Import a photograph — drag it in, paste it, or tap the frame.</li>
      <li>Choose the kind of note you want to write (reflection, quote, observation…).</li>
      <li>Write beside the photograph. Prompts can help you begin.</li>
      <li>Pick a design template and layout.</li>
      <li>Export your writing on its own, or merged with the photograph.</li>
    </ol>
    <h3>Keyboard shortcuts</h3>
    <ul>
      <li><strong>Ctrl/Cmd + S</strong> — save</li>
      <li><strong>Ctrl/Cmd + Z</strong> — undo · <strong>Shift + Ctrl/Cmd + Z</strong> — redo</li>
      <li><strong>Ctrl/Cmd + Alt + N</strong> — new project</li>
      <li><strong>Ctrl/Cmd + V</strong> — paste a photo from the clipboard</li>
    </ul>
    <h3>Good to know</h3>
    <ul>
      <li>Everything autosaves to this device. Nothing is uploaded.</li>
      <li>The photo inside its frame is a non-destructive crop — your original file is untouched.</li>
      <li>Templates restyle a page without losing your writing.</li>
    </ul>
    <p>Questions or ideas → <a href="mailto:hello@storitellah.com">hello@storitellah.com</a> ·
       Made by <a href="https://storitellah.com" target="_blank" rel="noopener">Storitellah</a></p>
  `);
}

// ============================================================ WORKSHOP MODE

const EXERCISES = [
  { title: 'One honest sentence', text: 'Write one sentence about what you were thinking when you made the photograph.', minutes: 3 },
  { title: 'Outside the frame', text: 'Write three things that were happening outside the photograph.', minutes: 5 },
  { title: 'A remembered sound', text: 'Describe one sound connected to the moment.', minutes: 3 },
  { title: 'A question', text: 'Write one question the photograph does not answer.', minutes: 3 },
  { title: 'Their words', text: 'Record one sentence spoken by the person in or near the photograph.', minutes: 4 },
  { title: 'Look again', text: 'Study the image for one minute, then write something you did not notice before.', minutes: 4 },
  { title: 'Before and after', text: 'Write what happened immediately before and after the photograph.', minutes: 6 },
];

let timerInterval = null;

export function openWorkshopModal() {
  openModal('Workshop mode', (body) => {
    let remaining = 0;
    const timerEl = h('div', { class: 'workshop-timer', 'aria-live': 'polite' }, '—:—');
    const minsInput = h('input', { type: 'number', min: 1, max: 60, value: 5, style: 'width:70px' });

    const fmt = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    const stopTimer = () => { clearInterval(timerInterval); timerInterval = null; };
    const startTimer = (mins) => {
      stopTimer();
      remaining = Math.round(mins * 60);
      timerEl.textContent = fmt(remaining);
      timerInterval = setInterval(() => {
        remaining--;
        timerEl.textContent = fmt(Math.max(0, remaining));
        if (remaining <= 0) { stopTimer(); timerEl.textContent = 'Time — pens down ✎'; }
      }, 1000);
    };

    body.append(
      h('p', {}, 'For teachers and facilitators. Pick an exercise, set the timer, and let the group write. Student writing stays on each student’s own device unless they choose to export it.'),
      h('div', { class: 'modal-row' },
        h('label', {}, 'Timed writing'), minsInput, h('span', {}, 'minutes'),
        h('button', { class: 'mini-btn', onclick: () => startTimer(+minsInput.value || 5) }, 'Start'),
        h('button', { class: 'mini-btn', onclick: () => { stopTimer(); timerEl.textContent = '—:—'; } }, 'Reset')),
      timerEl,
      h('h3', {}, 'Exercises'),
      ...EXERCISES.map((ex) => h('div', { class: 'exercise-card' },
        h('h4', {}, ex.title),
        h('p', {}, ex.text),
        h('div', { class: 'modal-actions', style: 'margin-top:8px' },
          h('button', { class: 'mini-btn', onclick: () => startTimer(ex.minutes) }, `Time it (${ex.minutes} min)`)))),
      h('h3', {}, 'Group formats'),
      h('ul', {},
        h('li', {}, 'Individual writing — quiet writing time with one exercise, then optional sharing.'),
        h('li', {}, 'Pair discussion — swap one exported page each and ask: “What does the writing add that the photo alone could not say?”'),
        h('li', {}, 'Photo sequence — arrange 3–5 pages in the filmstrip to tell one story; write a bridge note between each.'),
        h('li', {}, 'Facilitator presentation — use Preview and export a PDF to project finished pages for group discussion.')),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'primary', onclick: printWorksheet }, 'Print reflection worksheet')),
    );
  });
}

function printWorksheet() {
  let area = document.getElementById('print-area');
  if (!area) {
    area = document.createElement('div');
    area.id = 'print-area';
    area.style.display = 'none';
    document.body.appendChild(area);
  }
  const lines = '<div class="write-lines"></div>'.repeat(4);
  area.innerHTML = `
    <h1>PhotoNotes reflection worksheet</h1>
    <p>Name (optional): ______________________ &nbsp;&nbsp; Date: ____________</p>
    ${EXERCISES.slice(0, 5).map((ex) => `<h2>${ex.title}</h2><p>${ex.text}</p>${lines}`).join('')}
    <p style="margin-top:16pt">PhotoNotes by Storitellah — storitellah.com</p>`;
  window.print();
}

// ============================================================ FIND & REPLACE

export function openFindReplaceModal() {
  openModal('Find & replace', (body) => {
    const findIn = h('input', { type: 'text', placeholder: 'Find…', 'aria-label': 'Find text' });
    const replIn = h('input', { type: 'text', placeholder: 'Replace with…', 'aria-label': 'Replacement text' });
    const scopeSel = h('select', {},
      h('option', { value: 'page' }, 'This page'),
      h('option', { value: 'project' }, 'Whole project'));
    const result = h('p', { 'aria-live': 'polite' }, '');

    const run = (replace) => {
      const term = findIn.value;
      if (!term) { result.textContent = 'Type something to find.'; return; }
      const pages = scopeSel.value === 'page' ? [currentPage()] : state.project.pages;
      let count = 0;
      if (replace) snapshot();
      for (const p of pages) {
        for (const b of p.blocks) {
          const matches = (b.text || '').split(term).length - 1;
          if (!matches) continue;
          count += matches;
          if (replace) b.text = b.text.split(term).join(replIn.value);
        }
      }
      if (replace && count) commit('all');
      result.textContent = replace
        ? `Replaced ${count} occurrence${count === 1 ? '' : 's'}.`
        : `Found ${count} occurrence${count === 1 ? '' : 's'}.`;
    };

    body.append(
      h('div', { class: 'modal-row' }, h('label', {}, 'Find'), findIn),
      h('div', { class: 'modal-row' }, h('label', {}, 'Replace'), replIn),
      h('div', { class: 'modal-row' }, h('label', {}, 'Search in'), scopeSel),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'mini-btn', onclick: () => run(false) }, 'Count matches'),
        h('button', { class: 'primary', onclick: () => run(true) }, 'Replace all')),
      result,
    );
  });
}
