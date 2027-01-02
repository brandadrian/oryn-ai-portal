import { expect } from '@playwright/test';
import content from '../../src/content/2027/doener.json' with { type: 'json' };
import { test } from './game-page';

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
