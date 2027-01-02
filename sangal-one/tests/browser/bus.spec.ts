// The standard bus as a model (FR-087): loaded when it is near
import { expect } from '@playwright/test';
import { test } from './game-page';

const STATION = { x: -469, z: 101 };

interface Bus {
  x: number;
  z: number;
  v: number;
  ai: unknown;
  type: { kind: string };
  group: { getObjectByName: (name: string) => unknown };
}

interface BusWindow {
  fleet: Bus[];
}

/** Where the bus stands, in metres east of the player */
const BESIDE_M = 10;

test('a standard bus nearby gets its model', async ({ sharedGame: game }, { outputDir, project }) => {
  await game.jumpTo(STATION);
  // Where a bus happens to drive is left to chance, so one is taken out of the traffic and parked here
  const parkAndLook = () =>
    game.page.evaluate((beside) => {
      const bus = (window as unknown as BusWindow).fleet.find(({ type }) => type.kind === 'bus');
      if (!bus) throw new Error('no standard bus');
      Object.assign(bus, { ai: null, v: 0, x: window.x + beside, z: window.z });
      window.a = Math.PI / 2;
      return Boolean(bus.group.getObjectByName('near'));
    }, BESIDE_M);
  await expect.poll(parkAndLook, { timeout: 30_000 }).toBe(true);
  await game.page.screenshot({ path: `${outputDir}/../bus-${project.name}.png` });
  game.expectNoErrors();
});
