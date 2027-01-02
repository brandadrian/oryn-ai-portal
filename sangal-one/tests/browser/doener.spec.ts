import { expect } from '@playwright/test';
import content from '../../src/content/2027/doener.json' with { type: 'json' };
import { test } from './game-page';
import { isHolding, passTime } from './held-thing';

const { from, to } = content.front;
const [fromX = 0, fromZ = 0] = from;
const [toX = 0, toZ = 0] = to;
const length = Math.hypot(toX - fromX, toZ - fromZ);
const [ux, uz] = [(toX - fromX) / length, (toZ - fromZ) / length];
/** Metres from the left end of the front and into the house */
const inShop = (along: number, depth: number) => ({
  x: fromX + ux * along + uz * depth,
  z: fromZ + uz * along - ux * depth,
});
const DOOR_ALONG = 1.21;
const WALK_MS = 30_000;
const LOAD_MS = 20_000;
/** Cutting takes less than 4 s, eating less than 30 s */
const SERVED_S = 4;
const EATEN_S = 30;
const COUNTER = { along: 2.95, depth: 2.55 };

/** Walks on with the key W until the player is this deep in the house. Negative is the lane. */
async function walkTo(page: import('@playwright/test').Page, depth: number, turn: number): Promise<void> {
  await page.evaluate((angle) => {
    window.a = angle;
  }, turn);
  await page.keyboard.down('KeyW');
  await page.waitForFunction(
    ([startX, startZ, wayX, wayZ, goal]) => {
      const at = (window.x - startX) * wayZ - (window.z - startZ) * wayX;
      return goal > 0 ? at > goal : at < goal;
    },
    [fromX, fromZ, ux, uz, depth] as const,
    { timeout: WALK_MS },
  );
  await page.keyboard.up('KeyW');
}

/** In short steps from point to point, on the floors that lie there. Quicker than walking with the key */
const goAlong = (page: import('@playwright/test').Page, points: { x: number; z: number }[]): Promise<void> =>
  page.evaluate((way) => {
    const STEPS = 12;
    way.slice(1).forEach((to, i) => {
      const start = way[i] ?? to;
      for (let step = 1; step <= STEPS; step++) {
        window.x = start.x + ((to.x - start.x) * step) / STEPS;
        window.z = start.z + ((to.z - start.z) * step) / STEPS;
        window.levelStep();
      }
    });
  }, points);

test('walk into the Haus des Döners, be greeted and walk out again', async ({ game }) => {
  test.setTimeout(150_000);
  const { page } = game;
  const inwards = Math.atan2(uz, ux);
  await game.begin();
  await game.jumpTo(inShop(DOOR_ALONG, -2));
  await walkTo(page, 1.5, inwards);
  await expect(page.locator('#msg')).toHaveText(content.name);
  await expect(page.getByText(content.host.greetings[0] ?? '')).toBeVisible();
  await walkTo(page, -1.5, inwards + Math.PI);
  await expect(page.locator('#msg')).not.toHaveText(content.name);
});

test('order a Döner at the counter, eat it and hear the goodbye', async ({ game }) => {
  test.setTimeout(150_000);
  const { page } = game;
  const { order, host } = content;
  const offer = page.getByRole('group', { name: order.label });
  const way = [inShop(DOOR_ALONG, -2), inShop(DOOR_ALONG, 1.6), inShop(COUNTER.along, COUNTER.depth)];
  await game.begin();
  await game.jumpTo(inShop(DOOR_ALONG, -2));
  await goAlong(page, way);
  await expect(offer).toBeVisible({ timeout: LOAD_MS });
  for (const { text } of order.kinds) await expect(offer.getByRole('button', { name: text })).toBeVisible();
  expect(await isHolding(page)).toBe(false);

  await offer.getByRole('button', { name: order.kinds[2]?.text }).click();
  await expect(offer).toBeHidden();
  await passTime(page, SERVED_S);
  await expect(page.getByText(host.handing[0] ?? '')).toBeVisible();
  expect(await isHolding(page)).toBe(true);

  // One hand: nothing new while eating, and a new one afterwards
  await passTime(page, EATEN_S / 2);
  await expect(offer).toBeHidden();
  await passTime(page, EATEN_S / 2);
  await expect(offer).toBeVisible();
  expect(await isHolding(page)).toBe(false);

  // He says it while the player walks out, and it is gone a few seconds later
  const goodbye = expect(page.getByText(host.goodbyes[0] ?? '')).toBeVisible({ timeout: LOAD_MS });
  await Promise.all([goodbye, goAlong(page, way.reverse())]);
  await expect(offer).toBeHidden();
});
