import { Outcome, Place, PlannedClass, PlannedStudent } from '../services/schoolYearService';

export interface Choice {
  outcome: Outcome;
  /** The class of the new year; empty when the student leaves. */
  to?: Place | null;
}

export type Choices = Record<string, Choice>;

export interface PlaceOption extends Place {
  label: string;
  /** The school has no such class yet. */
  fresh: boolean;
}

export const placeLabel = (p: Place) => [p.className, p.section].filter(Boolean).join('-');

export const proposed = (s: PlannedStudent, outcome: Outcome = s.outcome): Choice => ({
  outcome,
  to: outcome === 'UP' ? s.next : outcome === 'STAYS' ? s.same : null,
});

/** The classes of the school, each with one more section, and those it does not have yet. */
export function placeOptions(classes: PlannedClass[], classNames: string[]): PlaceOption[] {
  const names = [...classNames, ...classes.map((c) => c.className).filter((n) => !classNames.includes(n))];
  return Array.from(new Set(names)).flatMap((className) => {
    const own = classes.filter((c) => c.className === className);
    const sections = own.map((c) => c.section.toUpperCase());
    const next = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((letter) => !sections.includes(letter));
    return [
      ...own.map((c) => ({ className, section: c.section, label: placeLabel(c), fresh: false })),
      ...(next ? [{ className, section: next, label: placeLabel({ className, section: next }), fresh: true }] : []),
    ];
  });
}

export interface ClassRow extends PlannedClass {
  coming: number;
  full: boolean;
}

/** The classes of the new year with the number of students each will have. */
export function classRows(classes: PlannedClass[], students: PlannedStudent[], choices: Choices, options: PlaceOption[]): ClassRow[] {
  const coming = new Map<string, number>();
  students.forEach((s) => {
    const to = choices[s.studentId]?.to;
    if (to) coming.set(placeLabel(to), (coming.get(placeLabel(to)) || 0) + 1);
  });
  return options.flatMap((o) => {
    const there = classes.find((c) => c.className === o.className && c.section === o.section);
    const count = coming.get(o.label) || 0;
    if (!there && !count) return [];
    const planned: PlannedClass = there || { ...o, exists: false, students: 0, monthly: false };
    return [{ ...planned, coming: count, full: !!planned.capacity && count + planned.students > planned.capacity }];
  });
}
