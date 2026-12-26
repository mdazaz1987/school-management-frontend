import axios, { AxiosInstance, AxiosError } from 'axios';
import { API_ORIGIN, API_URL } from '../config';
import { PageResponse } from '../types';
import { activeSchoolId, loginPath } from './session';

/** Turns an address the backend gives ("/api/...") into one the browser can load. */
export function resolveUrl(pathOrUrl?: string | null): string {
  if (!pathOrUrl) return '';
  if (/^(https?:|data:|blob:)/i.test(pathOrUrl)) return pathOrUrl;
  if (pathOrUrl.startsWith('/api/')) return `${API_ORIGIN}${pathOrUrl}`;
  return pathOrUrl;
}

/** The message to show for a failed request: what the backend says, or the given text. */
export function errorText(error: any, fallback = 'Something went wrong. Please try again.'): string {
  if (error?.isAxiosError && !error.response) return 'The server cannot be reached. Check the connection and try again.';
  const data = error?.response?.data;
  return (typeof data?.message === 'string' && data.message) || (!error?.isAxiosError && error?.message) || fallback;
}

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({ baseURL: API_URL });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      const school = activeSchoolId();
      if (school) config.headers['X-School-Id'] = school;
      // The browser has to set the type of an upload itself, because it adds the boundary
      if (config.data instanceof FormData) config.headers.delete('Content-Type');
      return config;
    });

    this.api.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        // A 401 from the login call means a wrong password: let the login page show the message
        const isLoginCall = error.config?.url?.endsWith('/auth/login');
        if (error.response?.status === 401 && !isLoginCall) {
          const next = loginPath();
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (window.location.pathname !== next) window.location.href = next;
        }
        return Promise.reject(error);
      }
    );
  }

  async get<T>(url: string, params?: any): Promise<T> {
    return (await this.api.get<T>(url, { params })).data;
  }

  async post<T>(url: string, data?: any, config?: any): Promise<T> {
    return (await this.api.post<T>(url, data, config)).data;
  }

  async put<T>(url: string, data?: any): Promise<T> {
    return (await this.api.put<T>(url, data)).data;
  }

  async patch<T>(url: string, data?: any): Promise<T> {
    return (await this.api.patch<T>(url, data)).data;
  }

  async delete<T>(url: string): Promise<T> {
    return (await this.api.delete<T>(url)).data;
  }

  /** A file that needs a login, such as a homework attachment or a gallery photo. */
  async blob(url: string, params?: any): Promise<Blob> {
    // Addresses from the backend already contain "/api"
    const path = url.startsWith('/api/') ? `${API_ORIGIN}${url}` : url;
    return (await this.api.get(path, { params, responseType: 'blob' })).data as Blob;
  }

  /** Raw axios instance for special cases */
  getAxiosInstance(): AxiosInstance {
    return this.api;
  }
}

export const apiService = new ApiService();
export default apiService;

/** One page of a list, whichever way the server writes the numbers. */
export function toPage<T>(raw: any, map: (item: any) => T = (x) => x): PageResponse<T> {
  const { content = [], page = raw } = raw || {};
  return { content: content.map(map), totalElements: page.totalElements ?? content.length, totalPages: page.totalPages ?? 1, number: page.number ?? 0, size: page.size ?? content.length };
}
