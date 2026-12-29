declare global {
    interface Window {
        __DOMAIN__?: string;
    }
}

// The Express server injects window.__DOMAIN__ from the DOMAIN env var into index.html.
// During local Vite development the dev server proxies API calls to the local backend.
export const DOMAIN = window.__DOMAIN__ || 'http://localhost:3001';
