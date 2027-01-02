import { expect, test } from '@playwright/test';
import { GamePage } from './game-page';

/** Every year loads only its own folder. New years are added here with their name. */
const YEARS = ['2027'];
const YEAR_FOLDER = /\/(?:data|assets|assets\/models)\/(\d{4})\//;

for (const year of YEARS) {
  test(`${year} loads nothing of another year`, async ({ page }) => {
    const folders = new Set<string>();
    page.on('request', (request) => {
      const folder = YEAR_FOLDER.exec(request.url())?.[1];
      if (folder) folders.add(folder);
    });
    const game = new GamePage(page);
    await game.open();
    await game.begin();
    await game.jumpTo({ x: -480, z: 60 });
    expect([...folders]).toEqual([year]);
    game.expectNoErrors();
  });
}
