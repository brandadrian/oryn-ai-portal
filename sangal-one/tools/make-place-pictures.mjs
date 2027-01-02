// Takes the pictures of the loading screen from the game itself, one per start place.
// Usage: tools/node.sh npm run build:test && node tools/make-place-pictures.mjs   (needs a browser with graphics)
// BROWSER_PATH chooses another browser than the one of Playwright
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4190;
const SIZE = { width: 1280, height: 720 };
const QUALITY = 0.72;
/** Nothing new is loaded for this long: the place is complete */
const QUIET_MS = 4000;
const TIMEOUT_MS = 240_000;

const { pictures } = JSON.parse(readFileSync('src/content/2027/loading.json', 'utf8'));
const server = spawn('node', ['tests/browser/server.mjs', 'dist-test', String(PORT)], { stdio: 'inherit' });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: SIZE });
let lastLoad;
page.on('requestfinished', () => (lastLoad = Date.now()));
try {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForFunction(() => window.lastUI > 0, null, { timeout: TIMEOUT_MS });
  for (const [index, name] of (await page.locator('[data-place] b').allTextContents()).entries()) {
    const file = `public/${pictures[name]}`;
    await page.evaluate(() => window.showStart());
    await page.click(`[data-place="${index}"]`);
    await page.click('#go:not([disabled])', { timeout: TIMEOUT_MS });
    await page.waitForFunction(() => document.getElementById('loading').hidden, null, {
      timeout: TIMEOUT_MS,
    });
    lastLoad = Date.now();
    while (Date.now() - lastLoad < QUIET_MS) await page.waitForTimeout(500);
    // Only the city, without the displays
    await page.addStyleTag({
      content: 'body > :not(#game, #loading, #start) { visibility: hidden !important }',
    });
    const shot = await page.screenshot({ type: 'png' });
    const webp = await page.evaluate(
      async ([png, quality]) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        Object.assign(canvas, { width: image.width, height: image.height });
        canvas.getContext('2d').drawImage(image, 0, 0);
        return canvas.toDataURL('image/webp', quality).split(',')[1];
      },
      [shot.toString('base64'), QUALITY],
    );
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(webp, 'base64'));
    console.log(name, file, Math.round((webp.length * 0.75) / 1000), 'kB');
    await page.addStyleTag({ content: 'body > * { visibility: visible !important }' });
  }
} finally {
  await browser.close();
  server.kill();
}
