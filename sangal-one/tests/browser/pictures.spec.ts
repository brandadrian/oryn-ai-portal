import { expect } from '@playwright/test';
import { rmSync } from 'node:fs';
import { test } from './game-page';
import views from './views.json' with { type: 'json' };

const SUMMER_AFTERNOON = new Date(2027, 6, 2, 14, 20).getTime();
const SETTLE_MS = 2000;
const CAMERA_DISTANCE_M = 5;
/** People and vehicles are hidden, but their shadows and doors can differ a little */
const ALLOWED_DIFFERENCE = 0.03;
/** Between 0 (exact) and 1 */
const COLOR_TOLERANCE = 0.05;

test.use({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });

// Random numbers and clock are fixed, so that two runs of the same code give the same picture
test.beforeEach(async ({ page }) => {
  await page.addInitScript((time) => {
    let seed = 12345;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    window.Date = new Proxy(Date, {
      construct: (RealDate, parts: unknown[]) =>
        Reflect.construct(RealDate, parts.length ? parts : [time]) as Date,
      get: (RealDate, name) => (name === 'now' ? () => time : (Reflect.get(RealDate, name) as unknown)),
    });
  }, SUMMER_AFTERNOON);
});

for (const view of views) {
  test(view.name, async ({ page, game }, testInfo) => {
    await game.begin();
    await game.jumpTo(view);
    await page.waitForTimeout(SETTLE_MS);

    const picture = await page.evaluate(
      ([{ x, z, angle, pitch }, distance]) => {
        Object.assign(window, { x, z, a: angle, pitch, v: 0, camDistance: distance });
        for (const { group } of [...window.people, ...window.fleet]) if (group) group.visible = false;
        window.S.traverse((object) => {
          if ('isSprite' in object) object.visible = false;
        });
        window.placeCamera(1, false);
        window.hero.group.visible = false;
        window.R.shadowMap.needsUpdate = true;
        window.R.render(window.S, window.C);
        window.R.render(window.S, window.C);
        return window.R.domElement.toDataURL('image/png').split(',')[1] ?? '';
      },
      [view, CAMERA_DISTANCE_M] as const,
    );
    const reference = `${view.name}.png`;
    // Playwright only replaces references that differ a lot, but small changes must not add up over time
    if (testInfo.config.updateSnapshots === 'all') rmSync(testInfo.snapshotPath(reference), { force: true });
    expect(Buffer.from(picture, 'base64')).toMatchSnapshot(reference, {
      maxDiffPixelRatio: ALLOWED_DIFFERENCE,
      threshold: COLOR_TOLERANCE,
    });
  });
}
