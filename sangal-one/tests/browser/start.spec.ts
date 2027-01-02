import { expect } from '@playwright/test';
import { test } from './game-page';

test('start screen leads into the running game', async ({ game }) => {
  expect(await game.isOnStartScreen()).toBe(true);
  await game.begin();
  await expect(game.page.locator('#start')).toBeHidden();

  const framesBefore = await game.page.evaluate(() => window.R.info.render.frame);
  await game.page.waitForTimeout(1000);
  const framesAfter = await game.page.evaluate(() => window.R.info.render.frame);
  expect(framesAfter - framesBefore, 'frames within a second').toBeGreaterThan(10);
});
