import apiService from './api';
import { uploadFile } from './uploads';

export type ImportKind = 'students' | 'teachers';

/** The text is translated first; the values are put in afterwards. */
export interface ImportNote { text: string; values: Record<string, string> }

export interface CheckedRow {
  row: number;
  shown: string[];
  problems: ImportNote[];
  /** Why no login is made for a parent, although there is a number or an address. */
  hints: ImportNote[];
  /** The row as it is in the file; only for rows with a problem. */
  cells?: string[] | null;
}

export interface CheckedFile {
  headings: string[];
  notUsed: string[];
  shown: string[];
  rows: CheckedRow[];
  /** The rows that can be added, in the order to add them. */
  order: number[];
  /** How many of them have a parent who can get a login. */
  logins?: number | null;
}

export interface NewLogin {
  name: string;
  role: string;
  group?: string | null;
  admissionNumber?: string | null;
  mobile?: string | null;
  email?: string | null;
  password?: string | null;
  emailed: boolean;
}

export interface AddedRow { row: number; name?: string | null; problem?: ImportNote | null; logins: NewLogin[] }

export const importService = {
  template: (kind: ImportKind) => apiService.blob(`/imports/${kind}/template`),

  /** Saves nothing. */
  check: (kind: ImportKind, file: File) => uploadFile<CheckedFile>(`/imports/${kind}/check`, file),

  add: (kind: ImportKind, file: File, rows: number[], options: { parentLogins: boolean; sendEmails: boolean }) =>
    uploadFile<AddedRow[]>(`/imports/${kind}`, file, {
      rows: rows.join(','),
      parentLogins: String(options.parentLogins),
      sendEmails: String(options.sendEmails),
    }),

  /** An Excel file with these rows; the first one holds the headings. */
  table: async (rows: string[][]): Promise<Blob> =>
    (await apiService.getAxiosInstance().post('/imports/table', { rows }, { responseType: 'blob' })).data as Blob,
};
