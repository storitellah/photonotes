#!/usr/bin/env node
// PhotoNotes icon v2 — a tilted polaroid with a sunset scene and a
// handwritten note line: "photograph + written note", unique to PhotoNotes.
// Zero dependencies; writes PNG icons and favicon.ico.
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || '.';

// ---------- tiny PNG encoder ----------
function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = (c >>> 8) ^ table[(c ^ buf[i]) & 0xff];
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- raster helpers ----------
function makeCanvas(w, h) {
  const px = Buffer.alloc(w * h * 4);
  function set(x, y, r, g, b, a) {
    if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return;
    const i = (y * w + x) * 4;
    const sa = Math.min(1, a / 255);
    px[i] = Math.round(r * sa + px[i] * (1 - sa));
    px[i + 1] = Math.round(g * sa + px[i + 1] * (1 - sa));
    px[i + 2] = Math.round(b * sa + px[i + 2] * (1 - sa));
    px[i + 3] = Math.min(255, Math.round(255 * sa + px[i + 3] * (1 - sa)));
  }
  return { w, h, px, set };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// soft-edged rounded-rect coverage (alpha 0..1), edge softness in px
function rrAlpha(x, y, rx, ry, rw, rh, rad, soft = 0.8) {
  const cx = Math.max(rx + rad, Math.min(x, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(y, ry + rh - rad));
  const d = Math.hypot(x - cx, y - cy);
  return clamp01((rad - d) / soft + 0.5);
}
function circleAlpha(x, y, cx, cy, r, soft = 0.8) {
  return clamp01((r - Math.hypot(x - cx, y - cy)) / soft + 0.5);
}

// The mark: glass gradient square → tilted polaroid → sunset photo → ink squiggle
function drawIcon(size, { maskable = false } = {}) {
  const c = makeCanvas(size, size);
  const pad = maskable ? size * 0.13 : size * 0.04;
  const rad = maskable ? size * 0.14 : size * 0.22;
  const inner = size - pad * 2;

  // --- background: deep indigo → warm plum, with glass sheen ---
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const bgA = rrAlpha(x, y, pad, pad, inner, inner, rad);
      if (bgA <= 0) continue;
      const t = (x + y) / (2 * size);
      c.set(x, y, lerp(43, 116, t), lerp(45, 58, t), lerp(92, 114, t), 255 * bgA);
      const sheen = Math.max(0, 1 - (x + y * 1.35) / (size * 1.05));
      if (sheen > 0) c.set(x, y, 255, 255, 255, 30 * sheen * bgA);
    }
  }

  // --- tilted polaroid card ---
  const ang = -8 * Math.PI / 180;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  const cw = size * (maskable ? 0.47 : 0.62); // card width (maskable stays in the 80% safe zone)
  const ch = cw * 1.18;                        // card height (polaroid proportions)
  const ccx = size * 0.5, ccy = size * (maskable ? 0.5 : 0.49);
  const cardRad = cw * 0.045;

  // photo window inside the card (classic polaroid margins)
  const pm = cw * 0.075;                  // side/top margin
  const pw = cw - pm * 2;
  const ph = ch * 0.62;
  const px0 = pm, py0 = pm;

  // handwriting squiggle baseline in the caption strip
  const capY = ch * 0.815;
  const inkT = Math.max(0.7, size * 0.016); // ink half-thickness
  const sunR = pw * 0.16;
  const sunCx = px0 + pw * 0.30, sunCy = py0 + ph * 0.42;
  const groundY = py0 + ph * 0.70;

  const toCard = (x, y) => {
    const dx = x - ccx, dy = y - ccy;
    // rotate by -ang to enter card space
    return [dx * cos + dy * sin + cw / 2, -dx * sin + dy * cos + ch / 2];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const bgA = rrAlpha(x, y, pad, pad, inner, inner, rad);
      if (bgA <= 0) continue;

      // soft drop shadow (card sampled at an offset)
      const [sx, sy] = toCard(x - size * 0.028, y - size * 0.045);
      const shA = rrAlpha(sx, sy, 0, 0, cw, ch, cardRad, size * 0.04);
      if (shA > 0) c.set(x, y, 10, 8, 20, 90 * shA * bgA);

      const [u, v] = toCard(x, y);
      const cardA = rrAlpha(u, v, 0, 0, cw, ch, cardRad);
      if (cardA <= 0) continue;

      // card paper — warm off-white
      c.set(x, y, 250, 246, 238, 255 * cardA * bgA);

      // photo window
      const phA = rrAlpha(u, v, px0, py0, pw, ph, cw * 0.015);
      if (phA > 0) {
        const tv = clamp01((v - py0) / ph);
        // sunset sky: amber → dusk plum
        let r = lerp(244, 138, tv), g = lerp(166, 74, tv), b = lerp(112, 107, tv);
        // ground band
        if (v > groundY) { r = 62; g = 50; b = 70; }
        c.set(x, y, r, g, b, 255 * phA * cardA * bgA);
        // sun
        if (v <= groundY + 1) {
          const sA = circleAlpha(u, v, sunCx, sunCy, sunR, 1.2);
          if (sA > 0) c.set(x, y, 255, 233, 190, 235 * sA * phA * cardA * bgA);
        }
      }

      // handwritten note line: relaxed squiggle + full stop
      if (v > ph + pm && u > cw * 0.10 && u < cw * 0.68) {
        const wave = capY + Math.sin(((u - cw * 0.10) / (cw * 0.58)) * Math.PI * 3) * ch * 0.014;
        const d = Math.abs(v - wave);
        const ink = clamp01((inkT - d) / 0.9 + 0.5);
        if (ink > 0) c.set(x, y, 74, 56, 92, 225 * ink * cardA * bgA);
      }
      const dotA = circleAlpha(u, v, cw * 0.76, capY, inkT * 1.15, 0.9);
      if (dotA > 0 && v > ph + pm) c.set(x, y, 194, 109, 76, 235 * dotA * cardA * bgA);
    }
  }
  return c;
}

fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
for (const s of [192, 512]) {
  fs.writeFileSync(path.join(OUT, 'icons', `icon-${s}.png`), encodePNG(s, s, drawIcon(s).px));
}
fs.writeFileSync(path.join(OUT, 'icons', 'maskable-512.png'), encodePNG(512, 512, drawIcon(512, { maskable: true }).px));
fs.writeFileSync(path.join(OUT, 'icons', 'apple-touch-icon.png'), encodePNG(180, 180, drawIcon(180).px));

function makeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const img of images) {
    const e = Buffer.alloc(16);
    e[0] = img.size >= 256 ? 0 : img.size;
    e[1] = img.size >= 256 ? 0 : img.size;
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(img.png.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += img.png.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...images.map(i => i.png)]);
}
fs.writeFileSync(path.join(OUT, 'favicon.ico'), makeIco(
  [16, 32, 48].map((s) => ({ size: s, png: encodePNG(s, s, drawIcon(s).px) }))
));
console.log('PhotoNotes polaroid icons written to', path.resolve(OUT));
