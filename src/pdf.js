// PhotoNotes — minimal PDF writer.
// Builds a valid multi-page PDF where each page is one full-page JPEG
// (the rendered composition). No libraries, fully offline.

function pdfEscapeBytes(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}

/**
 * @param {Array<{jpeg:Uint8Array,width:number,height:number}>} pages
 * @param {{title?:string}} opts
 * @returns {Blob} application/pdf
 */
export function buildPdf(pages, opts = {}) {
  const objects = []; // array of Uint8Array | string, object n = index + 1
  const chunks = [];
  let length = 0;

  const push = (data) => {
    const bytes = typeof data === 'string' ? pdfEscapeBytes(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  const offsets = [];
  const addObject = (bodyParts) => {
    const num = offsets.length + 1;
    offsets.push(length);
    push(`${num} 0 obj\n`);
    for (const part of bodyParts) push(part);
    push('\nendobj\n');
    return num;
  };

  // Reserve object numbers: 1 catalog, 2 pages tree, then per page: page, content, image.
  const pageObjNums = [];
  const kidsRefs = [];
  // We must know object numbers before writing; compute them: catalog=1, pages=2,
  // then for page i: page=3+i*3, content=4+i*3, image=5+i*3.
  const catalogNum = 1;
  const pagesNum = 2;
  pages.forEach((_, i) => kidsRefs.push(`${3 + i * 3} 0 R`));

  // Object 1: catalog
  offsets.push(length);
  push(`1 0 obj\n<< /Type /Catalog /Pages ${pagesNum} 0 R >>\nendobj\n`);
  // Object 2: pages tree
  offsets.push(length);
  push(`2 0 obj\n<< /Type /Pages /Kids [${kidsRefs.join(' ')}] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((p, i) => {
    const pageNum = 3 + i * 3;
    const contentNum = pageNum + 1;
    const imageNum = pageNum + 2;
    // PDF user space: 72 units per inch. Scale so long edge ≈ 11.7in (A4-ish),
    // preserving the composition's aspect ratio exactly.
    const maxPt = 842;
    const scale = maxPt / Math.max(p.width, p.height);
    const wPt = (p.width * scale).toFixed(2);
    const hPt = (p.height * scale).toFixed(2);

    offsets.push(length);
    push(`${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] ` +
      `/Resources << /XObject << /Im${i} ${imageNum} 0 R >> /ProcSet [/PDF /ImageC] >> ` +
      `/Contents ${contentNum} 0 R >>\nendobj\n`);

    const content = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im${i} Do\nQ\n`;
    offsets.push(length);
    push(`${contentNum} 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

    offsets.push(length);
    push(`${imageNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
    push(p.jpeg);
    push('\nendstream\nendobj\n');
  });

  // Info object
  const infoNum = 3 + pages.length * 3;
  const title = (opts.title || 'PhotoNotes').replace(/[()\\]/g, ' ');
  offsets.push(length);
  push(`${infoNum} 0 obj\n<< /Title (${title}) /Producer (PhotoNotes by Storitellah) >>\nendobj\n`);

  const xrefStart = length;
  const count = offsets.length + 1;
  let xref = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info ${infoNum} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
}

/** Convert a canvas to the {jpeg,width,height} page entry buildPdf expects. */
export async function canvasToPdfPage(canvas, quality = 0.92) {
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  const buf = await blob.arrayBuffer();
  return { jpeg: new Uint8Array(buf), width: canvas.width, height: canvas.height };
}
