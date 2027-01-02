import { defineConfig, devices } from '@playwright/test';

// A second copy of the game can be tested at the same time on another port
const PORT = Number(process.env.GAME_PORT ?? 4175);
const url = process.env.GAME_URL ?? `http://127.0.0.1:${PORT}/`;

const launchOptions = {
  args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox'],
};
const exactMemory = ['--enable-precise-memory-info', '--js-flags=--expose-gc'];
launchOptions.args.push(...exactMemory);

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/details',
  snapshotPathTemplate: '../../test-references/{projectName}/{arg}{ext}',
  reporter: [['./brief-reporter.ts'], ['json', { outputFile: '../../test-results/results.json' }]],
  timeout: 60_000,
  workers: 2,
  fullyParallel: false,
  use: { baseURL: url, launchOptions, channel: 'chromium' },
  projects: [
    { name: 'pc', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'phone', use: { ...devices['iPhone 15 Pro landscape'], browserName: 'chromium' } },
  ],
  webServer: process.env.GAME_URL
    ? undefined
    : { command: `node tests/browser/server.mjs dist-test ${PORT}`, url, cwd: '../..' },
});
