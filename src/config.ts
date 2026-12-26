type AppConfig = { apiUrl?: string };

declare global {
  interface Window {
    APP_CONFIG?: AppConfig;
  }
}

/** Address of the backend: public/config.js first, then the build setting, then the address of this page. */
function findApiUrl(): string {
  const configured = window.APP_CONFIG?.apiUrl?.trim() || process.env.REACT_APP_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const { protocol, hostname, port, origin } = window.location;
  // On its own port the site has no backend behind it: the jar listens on 9090 of the same server
  if (port && port !== '80' && port !== '443') return `${protocol}//${hostname}:9090/api`;
  return `${origin}/api`;
}

export const API_URL = findApiUrl();
export const API_ORIGIN = new URL(API_URL, window.location.origin).origin;
