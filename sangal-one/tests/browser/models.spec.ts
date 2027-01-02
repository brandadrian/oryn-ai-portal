// FR-089: people near the player on the sample square get a body with a skeleton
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
    if (request.url().endsWith('.glb')) requested.push(request.url());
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

test('without the model files the simple figures stay', async ({ page }) => {
  await page.route('**/*.glb', (route) => route.abort());
  const game = new GamePage(page);
  await game.open();
  await game.begin();
  await game.jumpTo(MARKTPLATZ);
  await page.waitForTimeout(3000);
  expect(await modelled(page)).toBe(0);
  expect(await page.evaluate(() => window.people.some(({ group }) => group?.visible))).toBe(true);
});
