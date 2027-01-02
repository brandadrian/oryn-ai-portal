import { expect, type Page } from '@playwright/test';
import { test } from './game-page';

const STADIUM = 5;
const waitForever = (): void => {
  // Resolves never
};
const screen = (page: Page) => page.locator('#loading');

async function chooseAndGo(page: Page, place: number): Promise<void> {
  await page.click(`[data-place="${place}"]`);
  await page.click('#go:not([disabled])');
}

test('the loading screen is there before the code of the game', async ({ page }) => {
  // Never answered: the page has to do without
  await page.route('**/code/*.js', () => new Promise<void>(waitForever));
  await page.goto('', { waitUntil: 'commit' });
  await expect(screen(page)).toBeVisible();
  await expect(page.locator('#loading-saying')).not.toBeEmpty();
});

test('the loading screen is painted without any other file and covers title and map', async ({ page }) => {
  // Neither the code nor the styles ever arrive
  await page.route('**/code/*', () => new Promise<void>(waitForever));
  await page.goto('', { waitUntil: 'commit' });
  await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, {
    polling: 100,
  });
  await expect(screen(page)).toBeVisible();
  const isAnythingElseOnTop = await page.evaluate(() =>
    [...document.querySelectorAll('header, footer')].some((part) => {
      const { x, y, width, height } = part.getBoundingClientRect();
      const top = document.elementFromPoint(x + width / 2, y + height / 2);
      return top !== null && !top.closest('#loading');
    }),
  );
  expect(isAnythingElseOnTop).toBe(false);
});

test('nothing of the game is uncovered before the first picture of the city', async ({ page }) => {
  await page.addInitScript(() => {
    const seen = window as unknown as {
      framesAtOpening?: number;
      R?: { info: { render: { frame: number } } };
    };
    new MutationObserver((_changes, observer) => {
      if (!document.getElementById('loading')?.hidden) return;
      seen.framesAtOpening = seen.R?.info.render.frame ?? 0;
      observer.disconnect();
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  });
  await page.goto('', { waitUntil: 'commit' });
  await expect(screen(page)).toBeVisible();
  await expect(screen(page)).toBeHidden({ timeout: 60_000 });
  const frames = await page.evaluate(
    () => (window as unknown as { framesAtOpening?: number }).framesAtOpening,
  );
  expect(frames).toBeGreaterThan(0);
});

test('a failed file offers to try again', async ({ page }) => {
  await page.route('**/city.json', (route) => route.abort());
  await page.goto('');
  await expect(page.getByRole('button', { name: 'Nomol probiere' })).toBeVisible();
});

test('after the choice the game waits for the surroundings with picture and saying', async ({ game }) => {
  const { page } = game;
  await page.click(`[data-place="${STADIUM}"]`);
  await expect(page.locator('#go')).toBeEnabled({ timeout: 60_000 });
  // The tiles around the stadium are forgotten and come back slowly
  await page.route('**/*.tile', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    await route.continue();
  });
  await page.evaluate(() => {
    const city = window as unknown as {
      x: number;
      z: number;
      tilesAround: (x: number, z: number, reach: number) => string[];
      districts: { tiles: Map<string, unknown> };
    };
    for (const key of city.tilesAround(city.x, city.z, 150)) city.districts.tiles.delete(key);
    document.querySelector<HTMLButtonElement>('#go')?.click();
  });
  await expect(screen(page)).toBeVisible();
  await expect(page.locator('#loading-name')).toHaveText('Stadion');
  await expect(page.locator('#loading-picture')).toHaveAttribute('style', /stadion\.webp/);
  await expect(page.locator('#loading-saying')).not.toBeEmpty();
  await expect(screen(page)).toBeHidden({ timeout: 60_000 });
});

for (const place of [0, 1, 2, 3, 4, 5]) {
  test(`start place ${place} has its picture and opens`, async ({ game }) => {
    const { page } = game;
    await chooseAndGo(page, place);
    await expect(screen(page)).toBeHidden({ timeout: 60_000 });
    const name = await page.locator(`[data-place="${place}"] b`).textContent();
    const path = await page.evaluate(
      (key) =>
        (window as unknown as { content: { loading: { pictures: Record<string, string> } } }).content.loading
          .pictures[key ?? ''],
      name,
    );
    const picture = await page.request.get(path ?? 'missing');
    expect(picture.ok()).toBe(true);
    expect((await picture.body()).length).toBeLessThanOrEqual(150_000);
  });
}

test('a blocked tile offers to try again and to go back', async ({ page }) => {
  await page.goto('');
  await page.waitForFunction(() => window.lastUI > 0, null, { timeout: 60_000 });
  await page.route('**/*.tile', (route) => route.abort());
  // The button to start stays disabled, so the screen appears at the choice already
  await page.evaluate((place) => {
    document.querySelector<HTMLButtonElement>(`[data-place="${place}"]`)?.click();
  }, STADIUM);
  await expect(page.getByRole('button', { name: 'Nomol probiere' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Zrugg' }).click();
  await expect(screen(page)).toBeHidden();
  await expect(page.locator('#start')).toBeVisible();
});
