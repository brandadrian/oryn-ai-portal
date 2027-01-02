// FR-089: people near the player get a body with a skeleton
import { expect, test, type Page } from '@playwright/test';
import { GamePage } from './game-page';

const MARKTPLATZ = { x: -125, z: -163 };
const LOAD_MS = 20_000;

const modelled = (page: Page) =>
  page.evaluate(
    () => window.people.filter(({ group }) => group?.visible && group.userData.isModelled).length,
  );

test('near people get a model after the start, none on the lowest level', async ({ page }, testInfo) => {
  const requested: string[] = [];
  page.on('request', (request) => {
    // The figure of the player follows right after the first picture (FR-125)
    if (/(?<!saba|ueli)\.glb$/.test(request.url())) requested.push(request.url());
  });
  const game = new GamePage(page);
  await game.open();
  expect(requested, 'models asked for during the start').toEqual([]);
  await game.begin();
  await game.jumpTo(MARKTPLATZ);
  if (testInfo.project.name === 'phone') {
    await page.waitForTimeout(3000);
    expect(await modelled(page)).toBe(0);
  } else await expect.poll(() => modelled(page), { timeout: LOAD_MS }).toBeGreaterThan(0);
  game.expectNoErrors();
});

const wearsModel = (page: Page) => page.evaluate(() => Boolean(window.hero.group.getObjectByName('thigh_l')));

test('the player is a model on every level, as Saba and as Ueli', async ({ page }) => {
  const game = new GamePage(page);
  await game.open();
  for (const name of ['saba', 'ueli']) {
    await page.evaluate((id) => {
      window.chooseCharacter(id);
    }, name);
    await expect.poll(() => wearsModel(page), { timeout: LOAD_MS }).toBe(true);
  }
  game.expectNoErrors();
});

test('without the model files the simple figures stay', async ({ page }) => {
  await page.route('**/*.glb', (route) => route.abort());
  const game = new GamePage(page);
  await game.open();
  await game.begin();
  await game.jumpTo(MARKTPLATZ);
  await page.waitForTimeout(3000);
  expect(await modelled(page)).toBe(0);
  expect(await wearsModel(page)).toBe(false);
  expect(await page.evaluate(() => window.people.some(({ group }) => group?.visible))).toBe(true);
});
