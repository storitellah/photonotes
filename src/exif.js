// PhotoNotes — minimal, dependency-free EXIF reader for JPEG files.
// Extracts only the camera fields PhotoNotes displays. Runs entirely locally.

const TAGS = {
  0x010f: 'make',
  0x0110: 'model',
  0x8769: 'exifIFD',
  0x9003: 'dateTaken',
  0x829a: 'exposureTime',
  0x829d: 'fNumber',
  0x8827: 'iso',
  0x920a: 'focalLength',
  0xa434: 'lens',
};

function readValue(view, entryOffset, tiffStart, little) {
  const type = view.getUint16(entryOffset + 2, little);
  const count = view.getUint32(entryOffset + 4, little);
  const typeSizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const size = (typeSizes[type] || 1) * count;
  let valueOffset = entryOffset + 8;
  if (size > 4) valueOffset = tiffStart + view.getUint32(entryOffset + 8, little);

  try {
    if (type === 2) {
      // ASCII string
      let s = '';
      for (let i = 0; i < count - 1; i++) s += String.fromCharCode(view.getUint8(valueOffset + i));
      return s.trim();
    }
    if (type === 3) return view.getUint16(valueOffset, little);
    if (type === 4) return view.getUint32(valueOffset, little);
    if (type === 5) {
      const num = view.getUint32(valueOffset, little);
      const den = view.getUint32(valueOffset + 4, little);
      return den ? num / den : 0;
    }
    if (type === 10) {
      const num = view.getInt32(valueOffset, little);
      const den = view.getInt32(valueOffset + 4, little);
      return den ? num / den : 0;
    }
  } catch {
    return null;
  }
  return null;
}

function parseIFD(view, dirStart, tiffStart, little, out) {
  if (dirStart + 2 > view.byteLength) return;
  const entries = view.getUint16(dirStart, little);
  for (let i = 0; i < entries; i++) {
    const entryOffset = dirStart + 2 + i * 12;
    if (entryOffset + 12 > view.byteLength) return;
    const tag = view.getUint16(entryOffset, little);
    const name = TAGS[tag];
    if (!name) continue;
    if (name === 'exifIFD') {
      const sub = tiffStart + view.getUint32(entryOffset + 8, little);
      parseIFD(view, sub, tiffStart, little, out);
    } else {
      const v = readValue(view, entryOffset, tiffStart, little);
      if (v !== null && v !== '' && out[name] === undefined) out[name] = v;
    }
  }
}

/** Parse EXIF from a JPEG blob. Returns {} for non-JPEG or EXIF-free files. */
export async function readExif(blob) {
  try {
    const buf = await blob.slice(0, 256 * 1024).arrayBuffer();
    const view = new DataView(buf);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return {};

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset);
      if ((marker & 0xff00) !== 0xff00) break;
      const size = view.getUint16(offset + 2);
      if (marker === 0xffe1) {
        // APP1 — check for "Exif\0\0"
        if (view.getUint32(offset + 4) === 0x45786966) {
          const tiffStart = offset + 10;
          const byteOrder = view.getUint16(tiffStart);
          const little = byteOrder === 0x4949;
          if (little || byteOrder === 0x4d4d) {
            const firstIFD = view.getUint32(tiffStart + 4, little);
            const out = {};
            parseIFD(view, tiffStart + firstIFD, tiffStart, little, out);
            return normalise(out);
          }
        }
      }
      offset += 2 + size;
    }
  } catch {
    /* unreadable EXIF is fine — metadata is optional */
  }
  return {};
}

function normalise(raw) {
  const out = {};
  if (raw.dateTaken) {
    // "YYYY:MM:DD HH:MM:SS" -> readable
    const m = raw.dateTaken.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})/);
    out.dateTaken = m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : raw.dateTaken;
  }
  if (raw.make || raw.model) {
    const make = raw.make || '';
    const model = raw.model || '';
    out.camera = model.toLowerCase().startsWith(make.toLowerCase().split(' ')[0])
      ? model
      : `${make} ${model}`.trim();
  }
  if (raw.lens) out.lens = raw.lens;
  if (raw.iso) out.iso = `ISO ${raw.iso}`;
  if (raw.fNumber) out.aperture = `f/${Number(raw.fNumber.toFixed(1))}`;
  if (raw.exposureTime) {
    out.shutter = raw.exposureTime >= 1
      ? `${Number(raw.exposureTime.toFixed(1))}s`
      : `1/${Math.round(1 / raw.exposureTime)}s`;
  }
  if (raw.focalLength) out.focalLength = `${Math.round(raw.focalLength)}mm`;
  return out;
}
