/* global process, setTimeout, window, URL, console */
// node fingerprint.mjs <repoDir> <out> [port]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [dir, out, port = '5199'] = process.argv.slice(2);
const require = createRequire(dir + '/package.json');
const { chromium } = require('playwright-core');
const server = spawn('npx', ['vite', '--mode', 'test', '--port', port, '--strictPort'], {
  cwd: dir,
  stdio: 'ignore',
});
const keys = [
  '-1,2',
  '-2,2',
  '-2,3',
  '-1,3',
  '-1,1',
  '-3,3',
  '1,3',
  '0,3',
  '3,1',
  '0,2',
  '-1,0',
  '0,0',
  '0,1',
  '1,2',
  '-2,1',
];
try {
  await new Promise((r) => setTimeout(r, 4000));
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.lastUI > 0, null, { timeout: 180000 });
  const fn = fs.readFileSync(new URL('./page-fingerprint.txt', import.meta.url), 'utf8');
  const result = await page.evaluate(`(${fn})(${JSON.stringify(keys)})`);
  fs.writeFileSync(out, result + '\nerrors ' + JSON.stringify(errors) + '\n');
  console.log('lines', result.split('\n').length, 'errors', errors.length);
  await browser.close();
} finally {
  server.kill();
}
