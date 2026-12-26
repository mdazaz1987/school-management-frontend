import { alertText } from './alertTexts';

test('places are written the way each provider wants them, in the order the server fills them', () => {
  expect(alertText('ABSENCE', 'WHATSAPP', 'en', 'A $& School')).toContain('A $& School: {{1}} of class {{2}} was marked absent on {{3}}.');
  expect(alertText('FEE', 'SMS', 'hi', 'S')).toMatch(/##var1##.*##var2##.*##var3##/);
  expect(alertText('RESULT', 'SMS', 'en', 'S')).not.toMatch(/[{}]/);
});
