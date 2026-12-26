import { AdmissionPaper, SchoolRules, Student } from '../types';

/** The same names as in AdmissionPapers of the backend: these numbers have a field of their own. */
export const NUMBER_FIELDS: Record<string, 'aadhaarNumber' | 'apaarId' | 'birthCertificateNumber'> = {
  'Aadhaar card': 'aadhaarNumber',
  'APAAR ID card': 'apaarId',
  'Birth certificate': 'birthCertificateNumber',
};
const FROM_PREVIOUS_SCHOOL = ['Transfer certificate', 'Marksheet of the previous class'];
/** Every school has these in its list; what is not needed is set to "not asked". */
export const STANDARD_PAPERS = [...Object.keys(NUMBER_FIELDS), ...FROM_PREVIOUS_SCHOOL, 'Medical certificate', 'Caste certificate'];

type Rules = Pick<SchoolRules, 'admissionPapers'> | null | undefined;
const papersOf = (rules: Rules): AdmissionPaper[] => rules?.admissionPapers || [];
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const askedNumbers = (rules: Rules) => papersOf(rules).filter((p) => p.number !== 'NO');
export const askedCopies = (rules: Rules) => papersOf(rules).filter((p) => p.copy !== 'NO');

/** Papers of the previous school are compulsory only for a student who has one. */
export const isNeeded = (paper: AdmissionPaper, part: 'number' | 'copy', previousSchool?: string) =>
  paper[part] === 'REQUIRED' && (!FROM_PREVIOUS_SCHOOL.includes(paper.name) || !!previousSchool?.trim());

/** The compulsory copies that are not among these documents. */
export const missingCopies = (rules: Rules, documents: string[], previousSchool?: string): string[] =>
  askedCopies(rules).filter((p) => isNeeded(p, 'copy', previousSchool) && !documents.some((d) => same(d, p.name))).map((p) => p.name);

/** The compulsory numbers a saved student does not have. */
export const missingNumbers = (rules: Rules, student: Student, hasAadhaar: boolean): string[] =>
  askedNumbers(rules).filter((p) => isNeeded(p, 'number', student.academicInfo?.previousSchool)).filter((p) => {
    const field = NUMBER_FIELDS[p.name];
    if (field === 'aadhaarNumber') return !hasAadhaar;
    return field ? !student[field] : !student.idNumbers?.some((n) => same(n.name, p.name));
  }).map((p) => p.name);

/** The documents that were kept as ID attachments before there was a list of documents. */
export const olderCopies = (s: Student): string[] =>
  [s.aadhaarAttachmentId && 'Aadhaar card', s.apaarAttachmentId && 'APAAR ID card', s.birthCertificateAttachmentId && 'Birth certificate'].filter(Boolean) as string[];
