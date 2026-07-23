// PhotoNotes — pure layout geometry shared by the DOM editor and the
// canvas export renderer, so what you see is exactly what exports.

import { layoutById } from '../templates/templates.js';

/**
 * Compute the image frame and text area rectangles for a page.
 * All rects are fractions of the page (0..1) — resolution independent.
 *
 * @param {string} layoutId
 * @param {number} paddingPct  page margin as % of the short edge (0..12)
 * @param {boolean} hasImage
 * @param {number} pageAspect  pageW / pageH
 * @returns {{image:?Rect, text:Rect, overlay:boolean, card:boolean, gap:number}}
 */
export function computeLayout(layoutId, paddingPct, hasImage, pageAspect) {
  const def = layoutById(layoutId);
  const pad = (paddingPct || 0) / 100;
  // Convert the short-edge margin into x/y fractions.
  const padX = pageAspect >= 1 ? pad / pageAspect : pad;
  const padY = pageAspect >= 1 ? pad : pad * pageAspect;
  const inner = { x: padX, y: padY, w: 1 - padX * 2, h: 1 - padY * 2 };
  const gap = Math.min(0.035, pad === 0 ? 0.02 : pad * 0.8);

  if (!hasImage) {
    return { image: null, text: inner, overlay: false, card: false, gap };
  }

  if (def.kind === 'overlay') {
    return {
      image: { x: 0, y: 0, w: 1, h: 1 },
      text: inner,
      overlay: true,
      card: !!def.card,
      gap,
    };
  }

  if (def.kind === 'row') {
    const iw = inner.w * def.imageFrac - gap / 2;
    const tw = inner.w * (1 - def.imageFrac) - gap / 2;
    const imgX = def.reverse ? inner.x + tw + gap : inner.x;
    const txtX = def.reverse ? inner.x : inner.x + iw + gap;
    return {
      image: { x: imgX, y: inner.y, w: iw, h: inner.h },
      text: { x: txtX, y: inner.y, w: tw, h: inner.h },
      overlay: false,
      card: false,
      gap,
      magazine: !!def.magazine,
    };
  }

  // column
  const ih = inner.h * def.imageFrac - gap / 2;
  const th = inner.h * (1 - def.imageFrac) - gap / 2;
  const imgY = def.reverse ? inner.y + th + gap : inner.y;
  const txtY = def.reverse ? inner.y : inner.y + ih + gap;
  return {
    image: { x: inner.x, y: imgY, w: inner.w, h: ih },
    text: { x: inner.x, y: txtY, w: inner.w, h: th },
    overlay: false,
    card: false,
    gap,
    polaroid: !!def.polaroid,
  };
}

/**
 * Compute the drawn size and centre offset of a photo inside its frame.
 * transform: { mode:'fit'|'fill', zoom, x, y, rotation, flipH, flipV }
 * Offsets x/y are fractions of the frame size. Returns values in frame px.
 */
export function computeImagePlacement(iw, ih, fw, fh, t) {
  const rot = ((t.rotation || 0) * Math.PI) / 180;
  // Bounding box of the rotated image
  const cos = Math.abs(Math.cos(rot));
  const sin = Math.abs(Math.sin(rot));
  const bw = iw * cos + ih * sin;
  const bh = iw * sin + ih * cos;
  const fitScale = Math.min(fw / bw, fh / bh);
  const fillScale = Math.max(fw / bw, fh / bh);
  const base = t.mode === 'fit' ? fitScale : fillScale;
  const scale = base * (t.zoom || 1);
  return {
    scale,
    drawW: iw * scale,
    drawH: ih * scale,
    cx: fw / 2 + (t.x || 0) * fw,
    cy: fh / 2 + (t.y || 0) * fh,
    rotation: t.rotation || 0,
    flipH: !!t.flipH,
    flipV: !!t.flipV,
  };
}

/**
 * Shrink a layout slot so the image frame matches the photograph's own
 * aspect ratio exactly (centred in the slot). Used whenever the image is
 * not in 'fill' mode, so photographs always keep their original aspect
 * ratio with no cropping and no empty letterbox background.
 *
 * @param {Rect} rect       layout slot in page fractions
 * @param {number} imgAspect  image width / height
 * @param {number} pageAspect page width / height
 */
export function frameForImage(rect, imgAspect, pageAspect) {
  const slotAspect = (rect.w / rect.h) * pageAspect;
  if (imgAspect > slotAspect) {
    const h = rect.h * (slotAspect / imgAspect);
    return { x: rect.x, y: rect.y + (rect.h - h) / 2, w: rect.w, h };
  }
  const w = rect.w * (imgAspect / slotAspect);
  return { x: rect.x + (rect.w - w) / 2, y: rect.y, w, h: rect.h };
}

export const DESIGN_WIDTH = 1000; // font sizes are stored in units of page-width/1000
