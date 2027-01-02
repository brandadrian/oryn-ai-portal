import { expect } from '@playwright/test';
import { test } from './game-page';

const STADIUM = { x: -5320, z: 1890 };
const FAR_AWAY = { x: -151, z: -153 };
const PLAYERS_AND_COACHES = 22;
const VISITS = 4;

test('players and coaches stand on the pitch at every visit', async ({ game }) => {
  await game.begin();
  for (let visit = 1; visit <= VISITS; visit++) {
    await game.jumpTo(STADIUM);
    const findPeople = (count: number): boolean => {
      let isThere = false;
      window.S.traverse((object) => {
        const figures = object as unknown as {
          isInstancedMesh?: boolean;
          count?: number;
          geometry?: unknown;
        };
        if (figures.isInstancedMesh && figures.count === count && figures.geometry === window.shirtGeo)
          isThere = true;
      });
      return isThere;
    };
    await expect
      .poll(() => game.page.evaluate(findPeople, PLAYERS_AND_COACHES), {
        message: `figures at visit ${visit}`,
        timeout: 15_000,
      })
      .toBe(true);
    await game.jumpTo(FAR_AWAY);
  }
});
