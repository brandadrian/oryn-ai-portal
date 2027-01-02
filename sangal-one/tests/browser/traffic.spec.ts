import { expect } from '@playwright/test';
import { test } from './game-page';

const MARKTPLATZ = { x: -21, z: -214 };

/** What the former scripts of the road traffic put on window in the test build. */
interface TrafficWindow {
  rentalScooters: { list: { x: number; z: number; isShown: boolean }[] };
  fleet: { x: number; z: number; v: number; ai: unknown }[];
  nearVehicle: () => unknown;
  ride: unknown;
}

test('the player rents a scooter, rides and leaves it', async ({ sharedGame: game }, {
  outputDir,
  project,
}) => {
  await game.jumpTo(MARKTPLATZ);
  const nearest = () =>
    game.page.evaluate(() => {
      const { rentalScooters } = window as unknown as TrafficWindow;
      const distance = ({ x, z }: { x: number; z: number }) => Math.hypot(x - window.x, z - window.z);
      const [first] = rentalScooters.list
        .filter((scooter) => scooter.isShown)
        .sort((one, other) => distance(one) - distance(other));
      return first ? { x: first.x, z: first.z } : null;
    });
  await expect.poll(nearest, { timeout: 20_000 }).not.toBeNull();
  const scooter = await nearest();
  if (!scooter) throw new Error('no scooter');
  await game.jumpTo({ x: scooter.x + 0.9, z: scooter.z });
  const isRiding = () =>
    game.page.evaluate(() => {
      const { rentalScooters, ride } = window as unknown as TrafficWindow;
      return window.drive && rentalScooters.list.includes(ride as never);
    });
  await expect
    .poll(() => game.page.evaluate(() => (window as unknown as TrafficWindow).nearVehicle() !== null))
    .toBe(true);
  await game.page.evaluate(() => {
    window.toggleRide();
  });
  expect(await isRiding()).toBe(true);
  const start = await game.position();
  await game.page.evaluate(() => {
    window.keys = { KeyW: 1 };
  });
  await expect
    .poll(async () => {
      const now = await game.position();
      return Math.hypot(now.x - start.x, now.z - start.z);
    })
    .toBeGreaterThan(2);
  await game.page.screenshot({ path: `${outputDir}/../scooter-${project.name}.png` });
  await game.page.evaluate(() => {
    window.keys = {};
    window.v = 0;
    window.toggleRide();
  });
  expect(await isRiding()).toBe(false);
  game.expectNoErrors();
});

test('cars and vans drive through the old town', async ({ sharedGame: game }) => {
  await game.jumpTo(MARKTPLATZ);
  const fastest = () =>
    game.page.evaluate(() => {
      const { fleet } = window as unknown as TrafficWindow;
      return Math.max(0, ...fleet.filter((vehicle) => vehicle.ai).map((vehicle) => vehicle.v));
    });
  await expect.poll(fastest, { timeout: 20_000 }).toBeGreaterThan(2);
  game.expectNoErrors();
});
