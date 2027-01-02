import { defineConfig } from 'vitest/config';
import { contentCheck } from './tools/content-check';

export default defineConfig({
  base: './',
  plugins: [contentCheck()],
  build: { target: 'es2023', sourcemap: true, assetsDir: 'code', chunkSizeWarningLimit: 2500 },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
