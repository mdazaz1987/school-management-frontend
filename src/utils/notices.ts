import { NOTICES, NOTICE_WORDS } from '../i18n/notices';
import { Notification } from '../types';
import { formatDate, formatMoney, formatMonth, isoDay, parseDate } from './format';

type Lang = 'en' | 'hi' | 'ur';
type Translate = (text: string) => string;

const DAY = '\\d{2} [A-Z][a-z]{2} \\d{4}|\\d{4}-\\d{2}-\\d{2}';
const VALUES: Record<string, string> = {
  day: DAY, from: DAY, to: DAY, month: '[A-Z][a-z]+ \\d{4}', time: '\\d{2}:\\d{2}(?::\\d{2})?', end: '\\d{2}:\\d{2}(?::\\d{2})?',
  count: '\\d+', marks: '\\d+', full: '\\d+', now: '[\\d.]+', least: '[\\d.]+', more: '(?: [\\s\\S]*)?', reason: '[\\s\\S]+',
  money: '\\S+ -?[\\d,]+\\.\\d{2}', first: '\\S+ -?[\\d,]+\\.\\d{2}',
};

const known = NOTICES.map(([english, hi, ur]) => {
  const names: string[] = [];
  const pattern = english.split(/\{(\w+)\}/).map((part, i) => {
    if (i % 2 === 0) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    names.push(part);
    return `(${VALUES[part] || '.+?'})`;
  }).join('');
  return { pattern: new RegExp(`^${pattern}$`), names, hi, ur };
});

/** "05 Jan 2027" as "2027-01-05", which every browser reads. */
function isoOf(day: string): string {
  const [, d, m, y] = /^(\d{2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(day) || [];
  const month = 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m) / 3 + 1;
  return d ? `${y}-${String(month).padStart(2, '0')}-${d}` : day;
}

const money = (value: string) => {
  const [currency, amount] = value.split(' ');
  return /^[A-Z]{3}$/.test(currency) ? formatMoney(Number(amount.replace(/,/g, '')), currency) : value;
};

/** A message the server wrote, in the language of the person; anything else is given back as it is. */
export function noticeText(text: string, lang: Lang, t: Translate): string {
  if (lang === 'en') return text;
  const word = (value: string) => {
    const common = t(value);
    return common !== value ? common : NOTICE_WORDS[value]?.[lang === 'hi' ? 0 : 1] || value;
  };
  if (word(text) !== text) return word(text);
  for (const { pattern, names, [lang]: translated } of known) {
    const found = pattern.exec(text);
    if (found) {
      const values = Object.fromEntries(names.map((name, i) => [name, found[i + 1] || '']));
      return translated.replace(/\{(\w+)\}/g, (_, name) => {
        const value = values[name];
        if (['day', 'from', 'to'].includes(name)) return formatDate(isoOf(value));
        if (name === 'month') return formatMonth(isoOf(`01 ${value.slice(0, 3)} ${value.slice(-4)}`).slice(0, 7));
        if (name === 'money' || name === 'first') return money(value);
        if (name === 'fee') {
          const [fees, fine] = value.split(', with a late fine of ');
          return fees.split('; ').map(word).join('; ') + (fine ? `, ${word('with a late fine of')} ${money(fine)}` : '');
        }
        return ['kind', 'name', 'holiday', 'subject'].includes(name) ? word(value) : value;
      });
    }
  }
  return text;
}

/** Homework of the same day is one piece of news, however many teachers gave some. */
const TOGETHER = /^(New (assignment|quiz|study material)( for your child)?|Class diary|Due tomorrow|Work marked|Your child's work was marked)$/;

export interface NoticeGroup {
  /** The latest of them. */
  first: Notification;
  all: Notification[];
}

/** Keeps the order. Read and unread ones stay apart, so that something new is not hidden among the old. */
export function groupNotices(notices: Notification[]): NoticeGroup[] {
  const groups = new Map<string, NoticeGroup>();
  notices.forEach((n) => {
    const day = parseDate(n.createdAt);
    const key = !n.senderName && day && TOGETHER.test(n.title) ? [n.title, isoDay(day), n.isRead].join('|') : n.id;
    const group = groups.get(key);
    if (group) group.all.push(n);
    else groups.set(key, { first: n, all: [n] });
  });
  return Array.from(groups.values());
}
