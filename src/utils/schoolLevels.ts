import { SchoolClass, SchoolLevel } from '../types';

/** The same as SchoolTemplate.Level of the backend, which fills in the classes. */
export const SCHOOL_LEVELS: { value: SchoolLevel; label: string }[] = [
  { value: 'PRIMARY', label: 'Primary school (1 to 5)' },
  { value: 'PRIMARY_WITH_KG', label: 'Primary school (LKG to 5)' },
  { value: 'MIDDLE', label: 'Middle school (LKG to 8)' },
  { value: 'HIGH', label: 'High school (LKG to 10)' },
  { value: 'SENIOR_SECONDARY', label: 'Senior secondary school (LKG to 12)' },
];

/** Students choose a stream (science, commerce, arts) only in classes 11 and 12, however the school writes them. */
export function hasStreams(c?: Pick<SchoolClass, 'className'> | null): boolean {
  return /^(?:(?:class|standard|std|grade|कक्षा)[\s.-]*)?(?:1[12](?!\d)|xii?(?![a-z\d]))/i.test((c?.className || '').trim());
}

const classKey = (name?: string) => (name || '').toLowerCase().replace(/^\s*(class|standard|std|grade|कक्षा)(?![a-z])/, '').replace(/[\s\-_/.()]/g, '');

/** The class below in the list of the school ("UKG" for "1"); empty for the first one or a name that is not known. */
export function previousClass(c?: Pick<SchoolClass, 'className' | 'section'> | null, classNames: string[] = []): string {
  const key = classKey(c?.className);
  if (!key) return '';
  const keys = classNames.map(classKey);
  let place = keys.indexOf(key);
  // Older records hold the section in the name too, such as "LKG A" or "5-A"
  const section = classKey(c?.section);
  if (place < 0 && section && key.endsWith(section)) place = keys.indexOf(key.slice(0, -section.length));
  if (place > 0) return classNames[place - 1];
  // A school that starts at class 6 takes students from class 5
  const number = Number((place === 0 ? keys[0] : key).match(/^(\d+)(st|nd|rd|th)?$/)?.[1]);
  return number > 1 ? String(number - 1) : '';
}
