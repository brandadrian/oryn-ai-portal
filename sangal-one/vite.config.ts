import { defineConfig } from 'vitest/config';
import { contentCheck } from './tools/content-check';
import { loadingPage } from './tools/loading-page';

export default defineConfig({
  base: './',
  plugins: [contentCheck(), loadingPage()],
  build: { target: 'es2023', sourcemap: true, assetsDir: 'code', chunkSizeWarningLimit: 2500 },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
