import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'atlas-content-security-policy',
    transformIndexHtml(html, context) {
      const isDev = Boolean(context.server);
      const csp = isDev
        ? [
            "default-src 'self' http://127.0.0.1:5173",
            "script-src 'self' 'unsafe-inline' http://127.0.0.1:5173",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:",
            "font-src 'self' data:",
            "connect-src 'self' http://127.0.0.1:5173 ws://127.0.0.1:5173",
            "worker-src 'self' blob:",
            "frame-src 'none'",
            "object-src 'none'",
          ].join('; ')
        : PRODUCTION_CSP;
      return html.replace(
        '<!--ATLAS_CSP-->',
        `<meta http-equiv="Content-Security-Policy" content="${csp}" />`,
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), contentSecurityPolicy()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome128',
    sourcemap: false,
    // MapLibre GL JS is intentionally bundled for offline use; its single
    // renderer chunk is expected to exceed Vite's generic 500 kB hint.
    chunkSizeWarningLimit: 1600,
  },
});
