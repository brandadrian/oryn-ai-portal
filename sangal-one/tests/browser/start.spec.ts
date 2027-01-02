import { expect } from '@playwright/test';
import content from '../../src/content/2027/start.json' with { type: 'json' };
import { test } from './game-page';

const WALKED_M = 3;
const WALK_TIMEOUT_MS = 20_000;
/** Height of the ground under the feet in metres of the game, and the key that leads away from there */
const SPECIAL_PLACES = [
  { name: 'Stadion', ground: 'pitch', lowest: -11.7, highest: -11.6, key: 'KeyW' },
  // The surface of the water is at 101.05 and the way ahead leads into it
  { name: 'Drei Weieren', ground: 'shore', lowest: 101.2, highest: 103, key: 'KeyS' },
];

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

for (const { name, ground, lowest, highest, key } of SPECIAL_PLACES)
  test(`${name}: the player starts on the ${ground} and walks away from it freely`, async ({ game }) => {
    const { page } = game;
    const index = content.places.findIndex((place) => place.name === name);
    await page.locator(`#start [data-place="${index}"]`).click();
    await game.begin();
    const isOnGround = (): Promise<boolean> =>
      page.evaluate(
        ([low, high]) => {
          const { y } = window.hero.group.position;
          return y > low && y < high && !window.blocked(window.x, window.z);
        },
        [lowest, highest] as const,
      );
    await expect.poll(isOnGround).toBe(true);

    const start = await game.position();
    await page.keyboard.down(key);
    await page.waitForFunction(
      ([x, z, far]) => Math.hypot(window.x - x, window.z - z) > far,
      [start.x, start.z, WALKED_M] as const,
      { timeout: WALK_TIMEOUT_MS },
    );
    await page.keyboard.up(key);
    expect(await isOnGround(), `still on the ${ground}`).toBe(true);
  });
