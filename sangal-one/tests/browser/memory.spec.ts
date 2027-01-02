import { expect } from '@playwright/test';
import { watchMemory, readMemory } from './memory-meter';
import { test } from './game-page';

/** An iPhone 15 Pro threw the page away at about 1,300 MB and runs well at about 730 MB, see NFR-011 */
const LIMITS_MB = { pc: 2000, phone: 850 };
const MAX_CANVAS_MB = { pc: 200, phone: 120 };
const ROUNDS = 2;
const SETTLE_MS = 2500;
const TOUR = [
  { x: -488, z: 120 },
  { x: -163, z: -775 },
  { x: 480, z: -800 },
  { x: 598, z: 406 },
  { x: -5320, z: 1890 },
  { x: -151, z: -153 },
  { x: 760, z: -560 },
  { x: 368, z: 908 },
];

test.beforeEach(({ page }) => watchMemory(page));

test('memory stays below the limit during many jumps', async ({ game }, testInfo) => {
  test.setTimeout(180_000);
  await game.begin();
  const atStart = await readMemory(game.page);
  let highest = atStart;
  for (let round = 0; round < ROUNDS; round++) {
    for (const place of TOUR) {
      await game.jumpTo(place);
      await game.page.waitForTimeout(SETTLE_MS);
      const now = await readMemory(game.page);
      if (now.total > highest.total) highest = now;
    }
  }
  const device = testInfo.project.name as keyof typeof LIMITS_MB;
  testInfo.annotations.push({
    type: 'measured',
    description: `${atStart.total} MB at the start, at most ${highest.total} MB (${JSON.stringify(highest)})`,
  });
  expect(highest.total, 'MB in total').toBeLessThan(LIMITS_MB[device]);
  expect(highest.canvases, 'MB in canvases').toBeLessThan(MAX_CANVAS_MB[device]);
});
