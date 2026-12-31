/** How bright a colour is to the eye, from 0 to 1, as WCAG defines it. */
function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The colour, made darker until white text on it is easy to read. Null when it is not written like "#0d6efd". */
export function readableColor(hex?: string | null): string | null {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return null;
  let rgb = [1, 3, 5].map((i) => parseInt(hex!.slice(i, i + 2), 16));
  // 4.5 is asked for on white; a little more, because the pages are light grey
  while (1.05 / (luminance(rgb) + 0.05) < 4.9) rgb = rgb.map((v) => Math.floor(v * 0.96));
  return `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
