import { expect, type Page } from '@playwright/test';
import { test } from './game-page';

const WINDOWS = [
  { name: 'settings', trigger: '#settingsTrigger', window: '#settings', key: 'KeyO' },
  { name: 'controls and credits', trigger: '#infoTrigger', window: '#info', key: 'KeyI' },
  { name: 'known places', trigger: '#guideTrigger', window: '#guide', key: 'KeyL' },
];
const JUMP_TIMEOUT_MS = 30_000;

/** Names of the controls that something else covers, even after scrolling to them. */
function coveredControls(page: Page, root: string): Promise<string[]> {
  return page.locator(root).evaluate((container) => {
    const covered: string[] = [];
    for (const control of container.querySelectorAll<HTMLElement>('button, input, a')) {
      if (!control.checkVisibility()) continue;
      control.scrollIntoView({ block: 'center' });
      const [box] = control.getClientRects();
      if (!box) continue;
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      if (!top || !control.contains(top)) covered.push(control.textContent || control.id);
    }
    return covered;
  });
}

test('every control of the start screen can be pressed', async ({ game }) => {
  expect(await coveredControls(game.page, '#start')).toEqual([]);
  await game.page.locator('#start [data-figure=ueli]').click();
  await expect(game.page.locator('#start [data-figure=ueli]')).toHaveAttribute('aria-pressed', 'true');
  await expect(game.page.locator('#start [data-figure=saba]')).toHaveAttribute('aria-pressed', 'false');
  await game.page.locator('#start [data-place="3"]').click();
  await game.begin();
  await expect.poll(async () => Math.round((await game.position()).x)).toBe(480);
});

for (const { name, trigger, window, key } of WINDOWS) {
  test(`every control of the window «${name}» can be pressed`, async ({ sharedGame: game }, { project }) => {
    const { page } = game;
    await page.locator(trigger).click();
    await expect(page.locator(window)).toBeVisible();
    expect(await coveredControls(page, window)).toEqual([]);
    await page.locator(`${window} > button`).first().click();
    await expect(page.locator(window)).toBeHidden();
    game.expectNoErrors();

    if (project.use.hasTouch) return;
    await page.keyboard.press(key);
    await expect(page.locator(window)).toBeVisible();
    await page.locator(`${window} > button`).first().click();
    await expect(page.locator(window)).toBeHidden();
  });
}

test('the search finds a place by another name and Enter jumps there', async ({ sharedGame: game }) => {
  const { page } = game;
  await page.locator('#guideTrigger').click();
  await page.locator('#spotSearch').fill('hsg');
  await expect(page.locator('#guide nav:visible button').first()).toContainText('Universität');
  await page.locator('#spotSearch').press('Enter');
  await expect.poll(async () => (await game.position()).z, { timeout: JUMP_TIMEOUT_MS }).toBeLessThan(-700);
  // Known: the same Enter presses the button that opened the window, so it can be open again
  await page.evaluate(() => {
    window.archive.close();
  });
  game.expectNoErrors();
});

test('the key that opens the known places is not written into the search', async ({ sharedGame: game }, {
  project,
}) => {
  test.skip(Boolean(project.use.hasTouch), 'phones have no keys');
  const { page } = game;
  const field = page.locator('#spotSearch');
  await page.keyboard.down('l');
  await expect(field).toBeFocused();
  // Held down, the key repeats
  await page.keyboard.down('l');
  await page.keyboard.up('l');
  await expect(field).toHaveValue('');
  await page.keyboard.type('olma l');
  await expect(field).toHaveValue('olma l');
  await page.locator('#exitGuide').click();
  await expect(page.locator('#guide')).toBeHidden();
  game.expectNoErrors();
});

test('the search tells when nothing was found', async ({ sharedGame: game }) => {
  const { page } = game;
  await page.locator('#guideTrigger').click();
  await page.locator('#spotSearch').fill('qqqq');
  await expect(page.getByText('Nichts gefunden')).toBeVisible();
  await page.locator('#exitGuide').click();
  await expect(page.locator('#spotSearch')).toHaveValue('');
  game.expectNoErrors();
});
