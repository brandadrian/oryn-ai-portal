import { expect } from '@playwright/test';
import content from '../../src/content/2027/start.json' with { type: 'json' };
import { test } from './game-page';

const WALKED_M = 3;
const WALK_TIMEOUT_MS = 20_000;
/** Level of the ground under the feet, in metres of the game */
const SPECIAL_PLACES = [
  { name: 'Stadion', ground: 'pitch', level: -11.65 },
  { name: 'Drei Weieren', ground: 'jetty', level: 101.47 },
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

for (const { name, ground, level } of SPECIAL_PLACES)
  test(`${name}: the player starts on the ${ground} and walks away from it freely`, async ({ game }) => {
    const { page } = game;
    const index = content.places.findIndex((place) => place.name === name);
    await page.locator(`#start [data-place="${index}"]`).click();
    await game.begin();
    const heightOfFeet = (): Promise<number> => page.evaluate(() => window.hero.group.position.y);
    await expect.poll(heightOfFeet).toBeCloseTo(level, 1);
    expect(await page.evaluate(() => window.blocked(window.x, window.z))).toBe(false);

    const start = await game.position();
    await page.keyboard.down('KeyW');
    await page.waitForFunction(
      ([x, z, far]) => Math.hypot(window.x - x, window.z - z) > far,
      [start.x, start.z, WALKED_M] as const,
      { timeout: WALK_TIMEOUT_MS },
    );
    await page.keyboard.up('KeyW');
    expect(await heightOfFeet(), `still on the ${ground}`).toBeCloseTo(level, 1);
  });
