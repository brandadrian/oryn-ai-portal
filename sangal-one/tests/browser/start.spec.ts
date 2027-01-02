import { expect } from '@playwright/test';
import content from '../../src/content/2027/start.json' with { type: 'json' };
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

test('the start screen says who the figures are and what the places offer', async ({ game }) => {
  const page = game.page;
  for (const [id, { text }] of Object.entries(content.characters))
    await expect(page.locator(`#start [data-figure=${id}] span`)).toHaveText(text);

  const isPhone = test.info().project.name === 'phone';
  for (const [index, { text }] of content.places.entries()) {
    const card = page.locator(`#start [data-place="${index}"]`);
    await card.click();
    const shown = isPhone ? page.locator('#start .about') : card.locator('.story');
    await expect(shown).toHaveText(text);
    await expect(shown).toBeVisible();
  }
  await expect(page.locator(isPhone ? '#start .story' : '#start .about').first()).toBeHidden();
  await page.locator('#go').scrollIntoViewIfNeeded();
  await expect(page.locator('#go')).toBeInViewport();
});
