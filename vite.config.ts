import { defineConfig } from 'vite';

// GitHub Pages serves the site from /The-Journey-Beta/. Override with BASE=/ for other hosts.
// Two pages: index.html = the Living Island (phase 1), classic.html = the first beta (Island Workshop).
export default defineConfig({
  base: process.env.BASE ?? '/The-Journey-Beta/',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700, // three.js is most of the island bundle (about 145 KB gzip)
    rollupOptions: { input: { main: 'index.html', classic: 'classic.html' } },
  },
  test: { include: ['tests/**/*.test.ts'] },
});
