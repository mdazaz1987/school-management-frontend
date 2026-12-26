import apiService from './api';

/** Sends one file. */
export function uploadFile<T>(url: string, file: File, fields: Record<string, string | undefined> = {}): Promise<T> {
  const form = new FormData();
  form.append('file', file);
  Object.entries(fields).forEach(([name, value]) => {
    if (value) form.append(name, value);
  });
  return apiService.post<T>(url, form);
}
