import { hasStreams } from './schoolLevels';

test.each(['11', '12', 'Class 11', '11th', '12A', 'XI', 'XII-B', 'कक्षा 12'])('%s has streams', (className) => {
  expect(hasStreams({ className })).toBe(true);
});

test.each(['LKG', '1', '2', '10', 'X', 'IX', 'Class 10', '1-A', '110', ''])('"%s" has no streams', (className) => {
  expect(hasStreams({ className })).toBe(false);
});

test('no class has no streams', () => expect(hasStreams(undefined)).toBe(false));
