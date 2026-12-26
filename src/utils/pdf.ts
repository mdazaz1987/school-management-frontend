export interface PdfPage {
  /** The bytes of a JPEG picture. */
  jpeg: Uint8Array;
  width: number;
  height: number;
}

const A4 = [595, 842];

/** A PDF with one picture on each A4 page, turned the way the picture lies. */
export function pdfOfPictures(pages: PdfPage[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? Uint8Array.from(part, (c) => c.charCodeAt(0)) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (head: string, stream?: string | Uint8Array) => {
    offsets.push(length);
    add(`${offsets.length} 0 obj\n${head}\n`);
    if (stream !== undefined) {
      add('stream\n');
      add(stream);
      add('\nendstream\n');
    }
    add('endobj\n');
  };

  // Objects 1 and 2 are the document and its list of pages; each page then takes three
  const first = (page: number) => 3 + page * 3;
  add('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first(i)} 0 R`).join(' ')}] >>`);
  pages.forEach(({ jpeg, width, height }, i) => {
    const [paperWidth, paperHeight] = width > height ? [A4[1], A4[0]] : A4;
    const scale = Math.min(paperWidth / width, paperHeight / height);
    const [w, h] = [width * scale, height * scale];
    const draw = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((paperWidth - w) / 2).toFixed(2)} ${((paperHeight - h) / 2).toFixed(2)} cm /P Do Q`;
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${paperWidth} ${paperHeight}] /Contents ${first(i) + 1} 0 R /Resources << /XObject << /P ${first(i) + 2} 0 R >> >> >>`);
    object(`<< /Length ${draw.length} >>`, draw);
    object(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });
  const xref = length;
  add(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
  add(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const pdf = new Uint8Array(length);
  let at = 0;
  parts.forEach((part) => {
    pdf.set(part, at);
    at += part.length;
  });
  return pdf;
}
