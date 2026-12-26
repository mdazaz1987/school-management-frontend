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
