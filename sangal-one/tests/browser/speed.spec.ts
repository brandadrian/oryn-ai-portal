import { expect } from '@playwright/test';
import { test } from './game-page';

const places = [
  { name: 'Marktplatz', x: -151, z: -153 },
  { name: 'Multergasse', x: -114, z: 22 },
  { name: 'Neumarkt', x: -474, z: 311 },
  { name: 'Bahnhof', x: -488, z: 120 },
  { name: 'Hangstrasse', x: 464, z: 62 },
  { name: 'Universität', x: -163.4, z: -774.8 },
  { name: 'Stadion', x: -5320, z: 1890 },
];
const limits = {
  pc: { framesPerSecond: 50, drawCalls: 1800, triangles: 3_500_000 },
  phone: { framesPerSecond: 50, drawCalls: 1200, triangles: 1_800_000 },
};
/** Until the houses and streets around the place are built, this is about the speed afterwards */
const SETTLE_MS = 6000;
const MEASURE_MS = 3000;

for (const { name, ...place } of places) {
  test(name, async ({ sharedGame: game }, testInfo) => {
    await game.jumpTo(place);
    await game.page.waitForTimeout(SETTLE_MS);
    const measured = await game.page.evaluate(async (duration) => {
      const { info } = window.R;
      const firstFrame = info.render.frame;
      const start = performance.now();
      await new Promise((resolve) => setTimeout(resolve, duration));
      const seconds = (performance.now() - start) / 1000;
      return {
        framesPerSecond: Math.round((info.render.frame - firstFrame) / seconds),
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
      };
    }, MEASURE_MS);

    const limit = limits[testInfo.project.name as keyof typeof limits];
    testInfo.annotations.push({
      type: 'measured',
      description: `${measured.framesPerSecond} fps, ${measured.drawCalls} draw calls, ${measured.triangles} triangles`,
    });
    expect.soft(measured.framesPerSecond, 'frames per second').toBeGreaterThanOrEqual(limit.framesPerSecond);
    expect.soft(measured.drawCalls, 'draw calls').toBeLessThanOrEqual(limit.drawCalls);
    expect.soft(measured.triangles, 'triangles').toBeLessThanOrEqual(limit.triangles);
    game.expectNoErrors();
  });
}
