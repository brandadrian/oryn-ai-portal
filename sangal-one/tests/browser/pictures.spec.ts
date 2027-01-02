import { expect } from '@playwright/test';
import { rmSync } from 'node:fs';
import { test, type Position } from './game-page';
import views from './views.json' with { type: 'json' };

const SUMMER_AFTERNOON = new Date(2027, 6, 2, 14, 20).getTime();
const SETTLE_MS = 2000;
const CAMERA_DISTANCE_M = 5;
/** People and vehicles are hidden, but their shadows and doors can differ a little */
const ALLOWED_DIFFERENCE = 0.03;
/** Between 0 (exact) and 1 */
const COLOR_TOLERANCE = 0.05;

interface View extends Position {
  name: string;
  angle: number;
  pitch: number;
  /** The way down to a view below the ground, a jump always ends on the ground */
  walk?: [x: number, z: number][];
}

interface MovingThings {
  railway: { runs: Map<string, { model: { root: { visible: boolean } } | null }> };
  streetPeople: { pipos: { group?: { visible: boolean }; figure?: { group: { visible: boolean } } }[] };
}

/** Trains and Pipo stand somewhere else in every picture. Runs in the page. */
function hideMovingThings(): void {
  const { railway, streetPeople } = window as unknown as MovingThings;
  for (const { model } of railway.runs.values()) if (model) model.root.visible = false;
  for (const pipo of streetPeople.pipos) {
    const group = pipo.figure?.group ?? pipo.group;
    if (group) group.visible = false;
  }
}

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

for (const view of views as View[]) {
  test(view.name, async ({ page, game }, testInfo) => {
    await game.begin();
    const [start] = view.walk ?? [];
    await game.jumpTo(start ? { x: start[0], z: start[1] } : view);
    await page.waitForTimeout(SETTLE_MS);

    await page.evaluate(hideMovingThings);
    const picture = await page.evaluate(
      ([{ x, z, angle, pitch, walk = [] }, distance]) => {
        const way = [...walk, [x, z] as const];
        for (const [i, [toX, toZ]] of way.entries()) {
          const [fromX, fromZ] = way[i - 1] ?? [toX, toZ];
          const steps = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) * 4) || 1;
          for (let step = 1; walk.length && step <= steps; step++) {
            window.x = fromX + ((toX - fromX) * step) / steps;
            window.z = fromZ + ((toZ - fromZ) * step) / steps;
            window.levelStep();
          }
        }
        Object.assign(window, { x, z, a: angle, pitch, v: 0, camDistance: distance });
        for (const { group } of [...window.people, ...window.fleet]) if (group) group.visible = false;
        window.S.traverse((object) => {
          // The soft shadows of all people are one mesh, it still holds those of the people hidden above
          const isShadow = 'material' in object && object.material === window.blob;
          if ('isSprite' in object || isShadow) object.visible = false;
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
