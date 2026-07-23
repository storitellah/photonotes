// PhotoNotes — local-first storage on IndexedDB.
// Two stores: 'projects' (JSON documents) and 'images' (Blobs keyed by id).
// Nothing here ever touches the network.

const DB_NAME = 'photonotes';
const DB_VERSION = 1;
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('images')) {
        db.createObjectStore('images');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        const s = t.objectStore(store);
        const out = fn(s);
        t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : undefined);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      })
  );
}

export const db = {
  saveProject: (project) => tx('projects', 'readwrite', (s) => s.put(project)),
  getProject: (id) => tx('projects', 'readonly', (s) => s.get(id)),
  deleteProject: (id) => tx('projects', 'readwrite', (s) => s.delete(id)),
  listProjects: () => tx('projects', 'readonly', (s) => s.getAll()),

  saveImage: (id, blob) => tx('images', 'readwrite', (s) => s.put(blob, id)),
  getImage: (id) => tx('images', 'readonly', (s) => s.get(id)),
  deleteImage: (id) => tx('images', 'readwrite', (s) => s.delete(id)),
  listImageKeys: () => tx('images', 'readonly', (s) => s.getAllKeys()),

  async wipeAll() {
    const d = await openDB();
    await new Promise((resolve, reject) => {
      const t = d.transaction(['projects', 'images'], 'readwrite');
      t.objectStore('projects').clear();
      t.objectStore('images').clear();
      t.oncomplete = resolve;
      t.onerror = () => reject(t.error);
    });
    localStorage.removeItem('photonotes-settings');
    localStorage.removeItem('photonotes-last-project');
    localStorage.removeItem('photonotes-milestones');
  },

  // Remove image blobs no longer referenced by any project.
  async garbageCollectImages(projects) {
    const used = new Set();
    for (const p of projects) {
      for (const page of p.pages || []) {
        if (page.image && page.image.blobId) used.add(page.image.blobId);
      }
    }
    const keys = await this.listImageKeys();
    for (const k of keys) if (!used.has(k)) await this.deleteImage(k);
  },

  async storageEstimate() {
    if (navigator.storage && navigator.storage.estimate) {
      try { return await navigator.storage.estimate(); } catch { return null; }
    }
    return null;
  },
};

export function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

export function dataURLToBlob(dataURL) {
  const [head, data] = dataURL.split(',');
  const mime = (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
  if (/;base64$/.test(head)) {
    const bin = atob(data);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  return new Blob([decodeURIComponent(data)], { type: mime });
}
