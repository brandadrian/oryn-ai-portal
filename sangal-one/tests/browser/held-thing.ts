import type { Page } from '@playwright/test';
import type { Object3D } from 'three';

/** Whether something to eat is really drawn in the hand: it and everything that it hangs on must be visible */
export const isHolding = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const hero = (window.hero).group;
    let part = hero.getObjectByName('held-thing') ?? null;
    if (!part) return false;
    for (; part; part = part.parent) if (!part.visible) return false;
    return true;
  });

/** Lets the time of the player pass at once. A computer without a graphics card would need minutes for it */
export const passTime = (page: Page, seconds: number): Promise<void> =>
  page.evaluate((duration) => {
    const STEP_S = 0.05;
    for (let passed = 0; passed < duration; passed += STEP_S) window.heroStep(STEP_S);
  }, seconds);
