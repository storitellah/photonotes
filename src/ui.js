// PhotoNotes — small UI helpers: toasts, modal framework, live footer clock.

export function toast(message, kind = '') {
  const region = document.getElementById('toast-region');
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.3s';
    setTimeout(() => el.remove(), 350);
  }, 2600);
}

let lastFocus = null;

export function openModal(title, bodyBuilder) {
  const backdrop = document.getElementById('modal-backdrop');
  const body = document.getElementById('modal-body');
  lastFocus = document.activeElement;
  document.getElementById('modal-title').textContent = title;
  body.innerHTML = '';
  if (typeof bodyBuilder === 'string') body.innerHTML = bodyBuilder;
  else bodyBuilder(body);
  backdrop.hidden = false;
  document.getElementById('modal-close').focus();
  document.addEventListener('keydown', escClose);
}

export function closeModal() {
  const backdrop = document.getElementById('modal-backdrop');
  backdrop.hidden = true;
  document.getElementById('modal-body').innerHTML = '';
  document.removeEventListener('keydown', escClose);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

function escClose(e) {
  if (e.key === 'Escape') closeModal();
}

export function initModalChrome() {
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('pointerdown', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
}

// ---------------- footer clock ----------------

export function initFooterClock() {
  const el = document.getElementById('footer-datetime');
  const update = () => {
    const now = new Date();
    const date = now.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    el.textContent = `${date} · ${time}`;
  };
  update();
  setInterval(update, 15000);
}

// ---------------- element helper ----------------

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) el.setAttribute(k, v);
  }
  for (const c of children) {
    if (c == null) continue;
    el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}
