import { readableColor } from './color';

test('a dark colour stays, a light one becomes darker', () => {
  expect(readableColor('#800020')).toBe('#800020');
  expect(readableColor('#0d6efd')).not.toBe('#0d6efd');
  const yellow = readableColor('#ffd600')!;
  expect(yellow).toMatch(/^#[0-9a-f]{6}$/);
  expect(parseInt(yellow.slice(1, 3), 16)).toBeLessThan(0xa0);
  expect(readableColor('#ffffff')).toMatch(/^#[0-9a-f]{6}$/);
});

test('anything else is not a colour', () => {
  expect(readableColor('red')).toBeNull();
  expect(readableColor(undefined)).toBeNull();
});
