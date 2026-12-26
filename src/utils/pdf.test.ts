import { pdfOfPictures } from './pdf';

const jpeg = Uint8Array.from([0xff, 0xd8, 0x80, 0x00, 0xff, 0xd9]);
const text = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');

test('one page for each picture, and every object is where the table says', () => {
  const pdf = text(pdfOfPictures([{ jpeg, width: 1000, height: 1400 }, { jpeg, width: 1600, height: 900 }]));
  expect(pdf).toContain('/Count 2');
  expect(pdf).toContain('/MediaBox [0 0 595 842]');
  expect(pdf).toContain('/MediaBox [0 0 842 595]');
  expect(pdf.split(text(jpeg))).toHaveLength(3);

  const table = Number(/startxref\n(\d+)/.exec(pdf)![1]);
  expect(pdf.slice(table, table + 4)).toBe('xref');
  const offsets = Array.from(pdf.slice(table).matchAll(/(\d{10}) 00000 n/g), (m) => Number(m[1]));
  expect(offsets).toHaveLength(8);
  offsets.forEach((at, i) => expect(pdf.slice(at).startsWith(`${i + 1} 0 obj`)).toBe(true));
});
