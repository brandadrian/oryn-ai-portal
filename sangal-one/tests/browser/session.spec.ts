import { expect } from '@playwright/test';
import { test, type GamePage } from './game-page';

const OLMA = { x: 480, z: -800 };
const SAVE_INTERVAL_MS = 2300;

/** Loads the page again without the "page is being left" event, as when the browser throws the page away. */
async function interrupt(game: GamePage): Promise<void> {
  await game.page.evaluate(() => {
    const stored = Object.fromEntries(Object.entries(sessionStorage));
    window.addEventListener('pagehide', () => {
      Object.assign(sessionStorage, stored);
    });
  });
  await game.page.reload();
  await game.waitUntilRunning();
}

async function expectAtOlma(game: GamePage): Promise<void> {
  expect(await game.isOnStartScreen(), 'start screen is open').toBe(false);
  await expect.poll(async () => Math.round((await game.position()).x), { timeout: 15_000 }).toBe(OLMA.x);
}

test('goes on at the last place after an interruption', async ({ game }) => {
  await game.begin();
  await game.jumpTo(OLMA);
  await game.page.waitForTimeout(SAVE_INTERVAL_MS);
  await interrupt(game);
  await expectAtOlma(game);
});

test('goes on at the target when interrupted during a jump', async ({ game }) => {
  await game.begin();
  await game.page.evaluate(({ x, z }) => {
    window.jumpTo(x, z);
  }, OLMA);
  await interrupt(game);
  await expectAtOlma(game);
});

test('goes on after the graphics card was taken away', async ({ game }) => {
  await game.begin();
  await game.jumpTo(OLMA);
  const reloaded = game.page.waitForEvent('load');
  await game.page.evaluate(() => {
    window.R.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  });
  await reloaded;
  await game.waitUntilRunning();
  await expectAtOlma(game);
});

test('shows the start screen after a normal reload', async ({ game }) => {
  await game.begin();
  await game.page.waitForTimeout(SAVE_INTERVAL_MS);
  await game.page.reload();
  await game.waitUntilRunning();
  expect(await game.isOnStartScreen()).toBe(true);
});
