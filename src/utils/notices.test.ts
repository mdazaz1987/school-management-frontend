import { NOTICES } from '../i18n/notices';
import { Notification } from '../types';
import { setDateLanguage } from './format';
import { groupNotices, noticeText } from './notices';

const same = (text: string) => text;
const hi = (text: string) => noticeText(text, 'hi', same);

beforeAll(() => setDateLanguage('hi'));
afterAll(() => setDateLanguage('en'));

test('each translation keeps every value of the English sentence', () => {
  const values = (text: string) => (text.match(/\{\w+\}/g) || []).sort();
  NOTICES.forEach(([en, hindi, urdu]) => {
    expect(values(hindi)).toEqual(values(en));
    expect(values(urdu)).toEqual(values(en));
  });
});

test('what the server writes is shown in Hindi, with the date in Hindi too', () => {
  expect(hi('Absence alert')).toBe('अनुपस्थिति की सूचना');
  expect(hi('Riya Sharma was marked absent on 31 Dec 2026. Please contact the school if this is not correct.'))
    .toMatch(/^Riya Sharma 31 .+ 2026 को अनुपस्थित थे।/);
  expect(hi("New assignment 'Science: practice work' (Science) for 8-A from Sunita Rao. Due date: 06 Jan 2027."))
    .toMatch(/^होमवर्क: 'Science: practice work' \(Science\), कक्षा 8-A, Sunita Rao की ओर से। .* 2027।$/);
  expect(hi("New study material 'Notes' (Hindi) for 8-A.")).toBe("अध्ययन सामग्री: 'Notes' (Hindi), कक्षा 8-A।");
  expect(hi('Half Yearly Exam - English (1-A) is now on 23 Jan 2027 at 09:30.')).toMatch(/^Half Yearly Exam - English \(1-A\) अब 23 .* 09:30 बजे है।$/);
  expect(hi('Sunita Rao asked for leave from 2026-12-31 to 2027-01-01.')).toMatch(/^Sunita Rao ने 31 .* से 0?1 .* छुट्टी माँगी है।$/);
});

test('the money, the fee and the late fine of a payment are kept', () => {
  const text = hi('INR 6,550.00 (Library fee; Transport fee, with a late fine of INR 50.00) received for Riya Sharma. Receipt RCP-2026-000001.');
  expect(text).toContain('6,550');
  expect(text).toContain('पुस्तकालय फीस; परिवहन फीस, लेट फ़ाइन');
  expect(text).toContain('रसीद RCP-2026-000001।');
  expect(hi('INR 6,500.00 (Tuition fee) for Riya Sharma has been cancelled. Reason: Wrong amount. Receipt R-1 is no longer valid.')).toMatch(/कारण: Wrong amount। रसीद R-1/);
});

test('English and unknown texts stay as they are', () => {
  expect(noticeText('Absence alert', 'en', same)).toBe('Absence alert');
  expect(hi('Bring a water bottle tomorrow.')).toBe('Bring a water bottle tomorrow.');
});

test('homework of one day is one line; read, older and personal messages stay apart', () => {
  const one = (id: string, title: string, day: string, more = {}) => ({ id, title, message: '', createdAt: `${day}T10:00:00`, isRead: false, ...more } as Notification);
  const groups = groupNotices([
    one('1', 'New assignment', '2026-12-31'), one('2', 'Exam tomorrow', '2026-12-31'), one('3', 'New assignment', '2026-12-31'),
    one('4', 'New assignment', '2026-12-31', { isRead: true }), one('5', 'New assignment', '2026-12-30'),
    one('6', 'New assignment', '2026-12-31', { senderName: 'Sunita Rao' }),
  ]);
  expect(groups.map((g) => g.all.map((n) => n.id).join())).toEqual(['1,3', '2', '4', '5', '6']);
});
