import { expect } from '@playwright/test';
import { test, type GamePage } from './game-page';

const HOTSPOT = { x: 1454, z: -1475 };

/** Puts the player at a place of the training area, looking at another one. */
async function stand(game: GamePage, place: { x: number; z: number }, lookAt: { x: number; z: number }) {
  await game.page.evaluate(
    ([from, to]) => {
      const { frame } = window.footballTraining;
      const start = frame.toWorld(from);
      const end = frame.toWorld(to);
      Object.assign(window, { x: start.x, z: start.z });
      window.a = Math.atan2(end.x - start.x, start.z - end.z);
    },
    [place, lookAt] as const,
  );
}

const tally = (game: GamePage) => game.page.evaluate(() => ({ ...window.footballTraining.training.tally }));

test('the two practise in sight of the hotspot', async ({ sharedGame: game }, { outputDir, project }) => {
  await game.jumpTo(HOTSPOT);
  await game.page.evaluate(() => {
    window.a = Math.atan2(1500 - 1454, 1478 - 1475);
  });
  await expect.poll(() => game.page.evaluate(() => window.footballTraining.isActive)).toBe(true);
  await game.page.waitForTimeout(1500);
  await game.page.screenshot({ path: `${outputDir}/../football-${project.name}-hotspot.png` });
  game.expectNoErrors();
});

test('the player gets the ball and shoots at the goal', async ({ sharedGame: game }, {
  outputDir,
  project,
}) => {
  await game.jumpTo(HOTSPOT);
  await stand(game, { x: 3, z: 15.5 }, { x: -0.5, z: 0 });
  await expect(game.page.locator('.bubble:visible').first()).toBeVisible({ timeout: 10_000 });
  await game.page.screenshot({ path: `${outputDir}/../football-${project.name}-greeting.png` });
  await expect.poll(async () => (await tally(game)).shot, { timeout: 30_000 }).toBeGreaterThan(0);
  for (let i = 0; i < 5; i++) {
    await game.page.screenshot({ path: `${outputDir}/../football-${project.name}-shot-${i}.png` });
  }
  await expect
    .poll(
      async () => {
        const { goal, save, miss } = await tally(game);
        return goal + save + miss;
      },
      { timeout: 10_000 },
    )
    .toBeGreaterThan(0);
  game.expectNoErrors();
});

test('nobody walks through the goal', async ({ sharedGame: game }) => {
  await game.jumpTo(HOTSPOT);
  await stand(game, { x: 2, z: -4 }, { x: 2, z: 5 });
  const isBlocked = await game.page.evaluate(() => {
    const { x, z } = window.footballTraining.frame.toWorld({ x: 2, z: -2.1 });
    return window.blocked(x, z);
  });
  expect(isBlocked).toBe(true);
});

test('far away the training rests', async ({ sharedGame: game }) => {
  await game.jumpTo({ x: -100, z: -140 });
  await expect.poll(() => game.page.evaluate(() => window.footballTraining.isActive)).toBe(false);
  game.expectNoErrors();
});
