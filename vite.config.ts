import { defineConfig } from 'vite';

// GitHub Pages serves the site from /The-Journey-Beta/. Override with BASE=/ for other hosts.
export default defineConfig({
  base: process.env.BASE ?? '/The-Journey-Beta/',
  build: { target: 'es2020', assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'] },
});
