// PhotoNotes — bundled demo project.
// Demo "photographs" are generated locally as SVG scenes (no copyrighted
// or private images are packaged), then rasterised to PNG blobs.

import { db } from '../storage/db.js';
import { newProject, newPage, newBlock, uid } from '../src/state.js';

function svgScene({ w, h, sky, ground, sun, detail }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${ground[0]}"/><stop offset="1" stop-color="${ground[1]}"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  ${sun ? `<circle cx="${w * sun.x}" cy="${h * sun.y}" r="${Math.min(w, h) * sun.r}" fill="${sun.color}" opacity="0.9"/>` : ''}
  <rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="url(#gr)"/>
  ${detail || ''}
  <rect width="${w}" height="${h}" fill="#000" opacity="0.04"/>
</svg>`;
}

const SCENES = [
  {
    name: 'demo-street-evening.png',
    svg: svgScene({
      w: 1600, h: 1067,
      sky: ['#f4b183', '#e2725b'], ground: ['#5a4a52', '#2e2733'],
      sun: { x: 0.3, y: 0.42, r: 0.09, color: '#ffe3b3' },
      detail: `
        <rect x="1050" y="360" width="180" height="310" fill="#3a3140"/>
        <rect x="1260" y="420" width="140" height="250" fill="#463b4d"/>
        <rect x="1085" y="395" width="28" height="36" fill="#f6cf8b" opacity="0.85"/>
        <rect x="1140" y="455" width="28" height="36" fill="#f6cf8b" opacity="0.7"/>
        <ellipse cx="420" cy="760" rx="46" ry="12" fill="#241f2b" opacity="0.6"/>
        <path d="M410 640 q10 -26 22 0 l6 96 h-34 z" fill="#241f2b"/>
        <circle cx="421" cy="626" r="15" fill="#241f2b"/>`,
    }),
  },
  {
    name: 'demo-market-morning.png',
    svg: svgScene({
      w: 1600, h: 1067,
      sky: ['#bfd9e6', '#e9f1ef'], ground: ['#c9a36a', '#8f6f45'],
      sun: { x: 0.82, y: 0.2, r: 0.06, color: '#fff6dc' },
      detail: `
        <rect x="160" y="470" width="320" height="200" fill="#a8433a"/>
        <path d="M120 470 h400 l-40 -70 h-320 z" fill="#d9c08a"/>
        <circle cx="240" cy="700" r="26" fill="#d98f36"/>
        <circle cx="300" cy="706" r="26" fill="#c2662f"/>
        <circle cx="360" cy="700" r="26" fill="#d98f36"/>
        <path d="M980 600 q14 -34 28 0 l8 120 h-44 z" fill="#4b3a2f"/>
        <circle cx="994" cy="582" r="18" fill="#4b3a2f"/>
        <rect x="965" y="640" width="60" height="8" fill="#7a5c40"/>`,
    }),
  },
  {
    name: 'demo-window-rain.png',
    svg: svgScene({
      w: 1067, h: 1600,
      sky: ['#6a7b92', '#3f4a5c'], ground: ['#2b3140', '#1d212c'],
      detail: `
        ${Array.from({ length: 40 }, (_, i) =>
          `<line x1="${(i * 137) % 1067}" y1="${(i * 89) % 1500}" x2="${((i * 137) % 1067) - 14}" y2="${((i * 89) % 1500) + 90}" stroke="#cdd8e6" stroke-width="3" opacity="0.35"/>`).join('')}
        <rect x="140" y="1180" width="220" height="300" fill="#striped" fill-opacity="0"/>
        <circle cx="540" cy="1240" r="90" fill="#f2c14e" opacity="0.25"/>`,
    }),
  },
];

function svgToPngBlob(svgText, w, h) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('demo raster failed'))), 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('demo svg failed')); };
    img.src = url;
  });
}

export async function buildDemoProject() {
  const blobs = [];
  for (const scene of SCENES) {
    const m = scene.svg.match(/width="(\d+)" height="(\d+)"/);
    const w = +m[1], h = +m[2];
    const blob = await svgToPngBlob(scene.svg, w, h);
    const blobId = uid();
    await db.saveImage(blobId, blob);
    blobs.push({ blobId, name: scene.name, w, h, size: blob.size });
  }

  const project = newProject('My Neighbourhood Reflections (Demo)');
  project.pages = [];

  const mkImage = (i) => ({
    blobId: blobs[i].blobId, name: blobs[i].name, size: blobs[i].size,
    width: blobs[i].w, height: blobs[i].h, type: 'image/png', exif: {},
    transform: { mode: 'fill', zoom: 1, x: 0, y: 0, rotation: 0, flipH: false, flipV: false },
  });

  // Page 1 — reflection + observation, image left
  project.pages.push(newPage({
    image: mkImage(0),
    layoutId: 'image-left',
    templateId: 'reflection-journal',
    blocks: [
      newBlock('reflection', { text: 'I almost walked past this corner. The light was leaving quickly and I was tired, but something about the way the evening settled over the street made me stop. This is the road I have walked my whole life, and I had never really looked at it before.' }),
      newBlock('observation', { text: 'Behind me, a radio played from a shop doorway. Two children were racing bottle tops along the gutter. None of that is in the frame, but for me it is all still in the photograph.' }),
    ],
  }));

  // Page 2 — interview quote, magazine layout
  project.pages.push(newPage({
    image: mkImage(1),
    layoutId: 'magazine',
    templateId: 'interview',
    blocks: [
      newBlock('interview', {
        text: 'People think the market starts at sunrise. It starts long before that — in the dark, when we carry everything here on our backs. By the time you arrive with your camera, the hardest work is already done.',
        speakerMode: 'first', speakerName: 'Amina',
      }),
      newBlock('question', { text: 'What does the market look like at 4 a.m., before any customers arrive?' }),
    ],
  }));

  // Page 3 — memory, overlay
  project.pages.push(newPage({
    image: mkImage(2),
    layoutId: 'float-card',
    templateId: 'quote',
    formatId: 'portrait',
    blocks: [
      newBlock('memory', {
        text: 'Rain on this window always brings back my grandmother’s kitchen — the smell of tea, the sound of the roof. I took this photograph so I would not forget the feeling of waiting for the rain to stop.',
        pos: { x: 0.1, y: 0.55, w: 0.8 },
      }),
    ],
  }));

  return project;
}
