import { expect } from '@playwright/test';
import { test } from './game-page';

const OLD_TOWN = { west: -282, east: 157, north: -353, south: 190 };
const RANDOM_JUMPS = 200;

test('random places in the old town are never inside a wall', async ({ sharedGame: game }) => {
  const mistakes = await game.page.evaluate(
    ([area, count]) => {
      const between = (from: number, to: number) => from + Math.random() * (to - from);
      let stuck = 0;
      let cameraInWall = 0;
      for (let i = 0; i < count; i++) {
        window.jumpTo(between(area.west, area.east), between(area.north, area.south));
        window.a = between(0, 2 * Math.PI);
        if (window.hit(window.x, window.z) || window.blocked(window.x, window.z)) stuck++;
        window.camDistance = 9;
        window.placeCamera(1, false);
        if (window.solid(window.C.position.x, window.C.position.z)) cameraInWall++;
      }
      return { stuck, cameraInWall };
    },
    [OLD_TOWN, RANDOM_JUMPS] as const,
  );
  expect(mistakes).toEqual({ stuck: 0, cameraInWall: 0 });
  game.expectNoErrors();
});

test('a click on the large map jumps there', async ({ sharedGame: game }, { project }) => {
  await game.jumpTo({ x: -151, z: -153 });
  const press = async (x: number, y: number) => {
    await (project.use.hasTouch ? game.page.touchscreen.tap(x, y) : game.page.mouse.click(x, y));
  };
  const small = await game.page.locator('#map').boundingBox();
  if (!small) throw new Error('The small map is missing');
  await press(small.x + small.width / 2, small.y + small.height / 2);

  const large = await game.page.locator('#big').boundingBox();
  if (!large) throw new Error('The large map does not open');
  await press(large.x + large.width * 0.3, large.y + large.height * 0.5);

  await expect(game.page.locator('#big')).toBeHidden();
  await expect.poll(async () => (await game.position()).x).toBeLessThan(-200);
  game.expectNoErrors();
});

test('the car drives', async ({ sharedGame: game }) => {
  await game.jumpTo({ x: -480, z: 60 });
  const start = await game.position();
  await game.page.evaluate(() => {
    window.ownCar.x = window.x + 2.5;
    window.ownCar.z = window.z;
    window.toggleRide();
    window.keys = { KeyW: 1 };
  });
  await expect
    .poll(async () => {
      const now = await game.position();
      return Math.hypot(now.x - start.x, now.z - start.z);
    })
    .toBeGreaterThan(8);
  await game.page.evaluate(() => {
    window.keys = {};
    if (window.drive) window.toggleRide();
  });
  game.expectNoErrors();
});

test('Saba hits a passer-by with B, who runs away', async ({ sharedGame: game }) => {
  await game.jumpTo({ x: -151, z: -153 });
  await game.page.evaluate(() => {
    window.chooseCharacter('saba');
  });
  // People walk on, so the player steps in front of somebody and tries again if the punch misses
  await expect
    .poll(async () => {
      await game.page.evaluate(() => {
        const near = window.people.find(({ group }) => group?.visible)?.group?.position;
        if (!near) return;
        window.x = near.x;
        window.z = near.z + 1.2;
        window.a = 0;
      });
      await game.page.keyboard.press('KeyB');
      await game.page.waitForTimeout(400);
      return game.page.evaluate(() => window.people.some(({ out }) => out));
    })
    .toBe(true);
  await expect
    .poll(() => game.page.evaluate(() => window.people.some(({ out }) => out)), { timeout: 15_000 })
    .toBe(false);
  game.expectNoErrors();
});
