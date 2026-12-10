import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: 'portfolio-assets',
  css: { postcss: { plugins: [] } },
  server: { port: 7777 },
});
