import { expect } from '@playwright/test';
import { test } from './game-page';

const PIPO_AT_MARKTPLATZ = { x: -136.2, z: -152.6 };
const FAR_AWAY = { x: -136, z: -115 };
const NEAR = { x: -144, z: -154 };

test('Pipo calls out each time the player comes near', async ({ sharedGame: game }) => {
  // Hidden bubbles keep their last text
  const greeting = game.page.locator('.bubble:not([hidden])', { hasText: 'Hoi mitänaaaand!' });
  for (let visit = 0; visit < 2; visit++) {
    await game.jumpTo(FAR_AWAY);
    await game.page.waitForTimeout(11_000 * visit + 500);
    await expect(greeting).toBeHidden();
    await game.jumpTo(NEAR);
    await game.page.evaluate(({ x, z }) => {
      window.a = Math.atan2(x - window.x, window.z - z);
    }, PIPO_AT_MARKTPLATZ);
    await expect(greeting).toBeVisible({ timeout: 4000 });
  }
  const loadedVoices = await game.page.evaluate(() =>
    performance.getEntriesByType('resource').filter((entry) => entry.name.endsWith('pipo_hoi.mp3')),
  );
  expect(loadedVoices, 'the voice is loaded once').toHaveLength(1);
  game.expectNoErrors();
});
