let dateLanguage: string | undefined;

/** Dates follow the language chosen in the app, not that of the phone; the digits stay 0 to 9. */
export function setDateLanguage(lang: 'en' | 'hi' | 'ur') {
  const own = typeof navigator === 'undefined' ? '' : navigator.language || '';
  dateLanguage = lang === 'en' ? (/^en\b/.test(own) ? undefined : 'en-IN') : `${lang}-IN-u-nu-latn`;
}

/** The weekday, the month or another part of a day, in the chosen language. */
export const dateText = (date: Date | null | undefined, options: Intl.DateTimeFormatOptions) => date?.toLocaleDateString(dateLanguage, options) || '';

/** Shows an amount in the currency of the school. */
export function formatMoney(amount: number | null | undefined, currency?: string): string {
  const value = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : undefined, {
      style: 'currency',
      currency: currency || '',
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    // Not a currency code the browser knows
    return `${currency ? `${currency} ` : ''}${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
}

/** Reads "2025-06-01" as that day here, not as midnight in London (which can be the day before). */
export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value?: string | null, empty = '-'): string {
  const date = parseDate(value);
  return date ? date.toLocaleDateString(dateLanguage, { day: '2-digit', month: 'short', year: 'numeric' }) : empty;
}

/** The month of a day, such as "Jan 2027". */
export function monthOfDay(value?: string | null, empty = '-'): string {
  return parseDate(value)?.toLocaleDateString(dateLanguage, { month: 'short', year: 'numeric' }) || empty;
}

export function formatDateTime(value?: string | null, empty = '-'): string {
  const date = parseDate(value);
  return date
    ? date.toLocaleString(dateLanguage, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : empty;
}

/** The day as "2025-06-01", in the time zone of the school when it is given. */
export function isoDay(date: Date = new Date(), timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
}

/** "2026-12" as "December 2026". */
export function formatMonth(value: string): string {
  return parseDate(`${value}-01`)?.toLocaleDateString(dateLanguage, { month: 'long', year: 'numeric' }) || value;
}

/** The day that many days after "2025-06-01". */
export function addDays(day: string, days: number): string {
  const date = parseDate(day)!;
  date.setDate(date.getDate() + days);
  return isoDay(date);
}

/** "09:30:00" as "09:30". */
export function shortTime(value?: string | null): string {
  return value ? value.slice(0, 5) : '';
}

export function formatPercent(value?: number | null, empty = '-'): string {
  return value === null || value === undefined ? empty : `${Math.round(value * 10) / 10}%`;
}

/** Days from today to the given day; 0 is today, negative is past. */
export function daysUntil(value?: string | null, timeZone?: string): number | null {
  const date = parseDate(value);
  if (!date) return null;
  const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
  return Math.round((day(isoDay(date)) - day(isoDay(new Date(), timeZone))) / 86400000);
}

export function fullName(person?: { firstName?: string; lastName?: string } | null): string {
  return [person?.firstName, person?.lastName].filter(Boolean).join(' ');
}

/** "BANK_TRANSFER" as "Bank Transfer". */
export function readable(code?: string | null): string {
  return (code || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase())
    .replace(/\bUpi\b/, 'UPI')
    .replace(/\bHr\b/, 'HR');
}

/** Gives a file the browser already holds to the person. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A class with its section, such as "5-A". The server makes the name; the rest is for lists that lack it. */
export function classLabel(c?: { fullClassName?: string; className?: string; section?: string } | null): string {
  if (!c) return '';
  return c.fullClassName || [c.className, c.section].filter(Boolean).join('-');
}

/** Classes to choose from: those of now first, then the closed ones with their year. */
export function classChoices<T extends { id: string; isActive?: boolean; academicYear?: string; fullClassName?: string; className?: string; section?: string }>(classes?: T[] | null) {
  const closed = (c: T) => c.isActive === false;
  return [...(classes || [])].sort((a, b) => Number(closed(a)) - Number(closed(b)))
    .map((c) => ({ value: c.id, label: closed(c) ? [classLabel(c), c.academicYear].filter(Boolean).join(' • ') : classLabel(c) }));
}
