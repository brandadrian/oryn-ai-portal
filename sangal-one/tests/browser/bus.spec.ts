// The standard bus as a model (FR-087): loaded when it is near, with wheels that turn
import { expect } from '@playwright/test';
import { test } from './game-page';

const STATION = { x: -469, z: 101 };

interface Bus {
  x: number;
  z: number;
  a: number;
  type: { kind: string };
  group: {
    getObjectByName: (name: string) => { visible: boolean; rotation: { x: number } } | undefined;
  };
}

interface BusWindow {
  fleet: Bus[];
}

test('a standard bus nearby gets its model', async ({ sharedGame: game }, { outputDir, project }) => {
  await game.jumpTo(STATION);
  const nearest = () =>
    game.page.evaluate(() => {
      const [bus] = (window as unknown as BusWindow).fleet
        .filter(({ type }) => type.kind === 'bus')
        .sort(
          (one, other) =>
            Math.hypot(one.x - window.x, one.z - window.z) -
            Math.hypot(other.x - window.x, other.z - window.z),
        );
      return bus ? { x: bus.x, z: bus.z, a: bus.a } : null;
    });
  const bus = await nearest();
  if (!bus) throw new Error('no standard bus');
  await game.jumpTo({ x: bus.x + Math.cos(bus.a) * 7, z: bus.z + Math.sin(bus.a) * 7 });
  await expect
    .poll(
      () =>
        game.page.evaluate(() =>
          (window as unknown as BusWindow).fleet.some((one) => one.group.getObjectByName('near')),
        ),
      { timeout: 20_000 },
    )
    .toBe(true);
  // Stand beside it and look at it
  await game.page.evaluate(() => {
    const dressed = (window as unknown as BusWindow).fleet
      .filter((one) => one.group.getObjectByName('near'))
      .sort(
        (one, other) =>
          Math.hypot(one.x - window.x, one.z - window.z) - Math.hypot(other.x - window.x, other.z - window.z),
      )[0];
    if (!dressed) return;
    const angle = dressed.a + 0.7;
    window.x = dressed.x + Math.cos(angle) * 10;
    window.z = dressed.z + Math.sin(angle) * 10;
    window.a = angle - Math.PI / 2;
  });
  await game.page.waitForTimeout(1500);
  await game.page.screenshot({ path: `${outputDir}/../bus-${project.name}.png` });
  game.expectNoErrors();
});
