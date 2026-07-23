// PhotoNotes by Storitellah — offline-first service worker.
// Caches the whole application so it works with no internet connection.
// It never sends user data anywhere: there are no remote endpoints at all.

const CACHE = 'photonotes-v1.1.0';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './styles/main.css',
  './src/app.js',
  './src/state.js',
  './src/editor.js',
  './src/export.js',
  './src/exif.js',
  './src/layout.js',
  './src/pdf.js',
  './src/ui.js',
  './src/modals.js',
  './storage/db.js',
  './prompts/prompts.js',
  './templates/templates.js',
  './demo-projects/demo.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Only handle same-origin GET requests; PhotoNotes makes no other requests.
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
