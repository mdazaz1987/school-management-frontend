import { hasStreams, previousClass } from './schoolLevels';

test.each(['11', '12', 'Class 11', '11th', '12A', 'XI', 'XII-B', 'कक्षा 12'])('%s has streams', (className) => {
  expect(hasStreams({ className })).toBe(true);
});

test.each(['LKG', '1', '2', '10', 'X', 'IX', 'Class 10', '1-A', '110', ''])('"%s" has no streams', (className) => {
  expect(hasStreams({ className })).toBe(false);
});

test('no class has no streams', () => expect(hasStreams(undefined)).toBe(false));

const LIST = ['Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5'];
test.each([
  ['LKG', 'A', 'Nursery'], ['1', 'A', 'UKG'], ['5', 'B', '4'], ['Class 2', 'A', '1'], ['LKG A', 'A', 'Nursery'], ['3-A', 'A', '2'],
  ['Nursery', 'A', ''], ['Playgroup', 'A', ''],
])('before %s (section %s) comes "%s"', (className, section, before) => {
  expect(previousClass({ className, section }, LIST)).toBe(before);
});

test('the first class of a school that starts later', () => {
  expect(previousClass({ className: '6', section: 'A' }, ['6', '7', '8'])).toBe('5');
  expect(previousClass({ className: '1', section: 'A' }, ['1', '2'])).toBe('');
  expect(previousClass(undefined, ['1', '2'])).toBe('');
});
