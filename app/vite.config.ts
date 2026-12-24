import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { outDir: 'dist-site', assetsDir: 'app-assets', emptyOutDir: true, target: 'es2022', cssTarget: 'chrome111', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, modulePreload: { polyfill: false } },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
});
