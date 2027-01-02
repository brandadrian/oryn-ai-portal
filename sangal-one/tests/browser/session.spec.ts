import { expect } from '@playwright/test';
import { GamePage, test } from './game-page';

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

test('goes on at the same place after a normal reload, looking the same way', async ({ game }) => {
  await game.begin();
  await game.jumpTo(OLMA);
  const before = await game.page.evaluate(() => ({ x: window.x, z: window.z, angle: window.a }));
  await game.page.reload();
  await game.waitUntilRunning();
  await expectAtOlma(game);
  const after = await game.page.evaluate(() => ({ x: window.x, z: window.z, angle: window.a }));
  expect(Math.hypot(after.x - before.x, after.z - before.z), 'metres away').toBeLessThanOrEqual(3);
  expect(after.angle).toBeCloseTo(before.angle, 1);
});

test('shows the start screen in a new tab', async ({ game, context }) => {
  await game.begin();
  await game.page.waitForTimeout(SAVE_INTERVAL_MS);
  const other = new GamePage(await context.newPage());
  await other.open();
  expect(await other.isOnStartScreen()).toBe(true);
  other.expectNoErrors();
});

test('shows the start screen if the saved place is outside the city', async ({ game }) => {
  await game.begin();
  await game.page.evaluate(() => {
    window.addEventListener('pagehide', () => {
      const spot = { x: 99_999, z: 0, angle: 0 };
      sessionStorage.setItem('sangal.session.2027', JSON.stringify({ spot, left: true, restarts: 0 }));
    });
  });
  await game.page.reload();
  await game.waitUntilRunning();
  expect(await game.isOnStartScreen()).toBe(true);
});
