import { expect } from '@playwright/test';
import content from '../../src/content/2027/dreiweieren.json' with { type: 'json' };
import muehlegg from '../../src/content/2027/muehlegg.json' with { type: 'json' };
import { test } from './game-page';

const { at, turn, question, flavours, sellerLine } = content.kiosk;
const [houseX = 0, houseZ = 0] = at;
/** In front of the counter window: metres to the front and to the side of the middle of the house */
const FRONT_M = 2.5;
const ALONG_M = 1;
const counter = {
  x: houseX + FRONT_M * Math.sin(turn) + ALONG_M * Math.cos(turn),
  z: houseZ + FRONT_M * Math.cos(turn) - ALONG_M * Math.sin(turn),
};
const LOAD_MS = 20_000;
/** Eating takes 28 s of the game, a slow computer needs longer */
const EATEN_MS = 60_000;

test('fetch a Glace at the Milchhüsli and eat it', async ({ game }) => {
  test.setTimeout(150_000);
  await game.begin();
  await game.jumpTo(counter);
  const offer = game.page.getByRole('group', { name: question });
  await expect(offer).toBeVisible({ timeout: LOAD_MS });
  for (const { text } of flavours) await expect(offer.getByRole('button', { name: text })).toBeVisible();

  await offer.getByRole('button', { name: flavours[1]?.text }).click();
  await expect(offer).toBeHidden();
  await expect(game.page.getByText(sellerLine)).toBeVisible();

  // Nothing new while eating, and a new one afterwards
  await game.page.waitForTimeout(5000);
  await expect(offer).toBeHidden();
  await expect(offer).toBeVisible({ timeout: EATEN_MS });
});

/** Everything of the Glace is drawn with the arm of the player, it must not stay behind in the crowd */
const drawnGlace = (): boolean[] => {
  const arm = (
    window.hero as unknown as { limbs: { arm: { children: { type: string; visible: boolean }[] } }[] }
  ).limbs[1]?.arm;
  return (arm?.children ?? []).filter(({ type }) => type === 'Group').map(({ visible }) => visible);
};

test('the player starts without a Glace in the hand', async ({ game }) => {
  await game.begin();
  await game.page.waitForTimeout(1000);
  expect(await game.page.evaluate(drawnGlace)).toEqual([]);
});

test('buy a nut croissant at Kiosk Georg in St. Georgen (FR-109)', async ({ game }) => {
  const { guest, question: offerText, goods, sellerLine: thanks } = muehlegg.kiosk;
  const [x = 0, z = 0] = guest;
  await game.begin();
  await game.jumpTo({ x, z });
  const offer = game.page.getByRole('group', { name: offerText });
  await expect(offer).toBeVisible({ timeout: LOAD_MS });
  for (const { text } of goods) await expect(offer.getByRole('button', { name: text })).toBeVisible();
  await offer.getByRole('button', { name: goods[2]?.text }).click();
  await expect(offer).toBeHidden();
  await expect(game.page.getByText(thanks)).toBeVisible();
  expect(await game.page.evaluate(drawnGlace)).toEqual([true]);
});
