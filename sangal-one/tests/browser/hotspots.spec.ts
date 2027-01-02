import { expect } from '@playwright/test';
import { HOTSPOTS } from '../../src/legacy/ui/hotspots.js';
import { test } from './game-page';

const MAX_DISTANCE_M = 25;
const SETTLE_MS = 1000;

type Hotspot = [name: string, hint: string, x: number, z: number, lookX: number, lookZ: number];
const hotspots = Object.values(HOTSPOTS).flat() as Hotspot[];

for (const [name, , x, z] of hotspots) {
  test(name, async ({ sharedGame: game }) => {
    await game.jumpTo({ x, z });
    await game.page.waitForTimeout(SETTLE_MS);

    const arrival = await game.position();
    expect(Math.hypot(arrival.x - x, arrival.z - z), 'metres from the hotspot').toBeLessThan(MAX_DISTANCE_M);
    expect(await game.isOnStartScreen(), 'start screen is open').toBe(false);
    const isStuck = await game.page.evaluate(() => window.blocked(window.x, window.z));
    expect(isStuck, 'the player stands inside something').toBe(false);
    game.expectNoErrors();
  });
}
