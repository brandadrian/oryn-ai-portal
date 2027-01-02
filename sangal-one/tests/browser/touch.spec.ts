import { expect, type Page } from '@playwright/test';
import { test, type GamePage } from './game-page';

/** Controls of a phone, see FR-127 */
const OPEN_STREET = { x: -480, z: 60 };
/** Half the width of the figure, as a share of the height of the picture */
const FIGURE_HALF_WIDTH = 0.058;
const UPRIGHT = { width: 393, height: 659 };

test.beforeEach(({ sharedGame: game }, { project }) => {
  test.skip(!project.use.hasTouch, 'only for phones');
  game.expectNoErrors();
});

const shownButtons = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#tc .btns button')]
      .filter((button) => button.checkVisibility())
      .map((button) => (button.textContent || '?').replaceAll('\u00ad', '')),
  );

/** Puts the thumb on the joystick and pulls it, 1 is the edge. The thumb stays there. */
async function pullStick(page: Page, share: number): Promise<void> {
  await page.locator('#tc .stick').evaluate((stick, pulled) => {
    const { left, top, width } = stick.getBoundingClientRect();
    const radius = width / 2;
    const at = { pointerId: 7, pointerType: 'touch', clientX: left + radius, bubbles: true };
    stick.setPointerCapture = () => undefined;
    stick.dispatchEvent(new PointerEvent('pointerdown', { ...at, clientY: top + radius }));
    stick.dispatchEvent(new PointerEvent('pointermove', { ...at, clientY: top + radius * (1 - pulled) }));
  }, share);
}

const letStickGo = (page: Page): Promise<void> =>
  page.locator('#tc .stick').evaluate((stick) => {
    stick.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true }));
  });

/** The own car always stands at the place where the player left it. */
const placeCarBeside = (game: GamePage): Promise<void> =>
  game.page.evaluate(() => {
    window.cx = window.x - 2.5;
    window.cz = window.z;
  });

async function standAlone(game: GamePage, character: 'saba' | 'ueli'): Promise<void> {
  await game.jumpTo(OPEN_STREET);
  await game.page.evaluate((id) => {
    window.chooseCharacter(id);
    window.cx = window.x + 200;
  }, character);
}

test('the joystick walks, and runs at its edge', async ({ sharedGame: game }) => {
  const { page } = game;
  await standAlone(game, 'saba');
  const speed = () => page.evaluate(() => window.v);
  await pullStick(page, 0.6);
  await expect.poll(speed).toBeCloseTo(0.6 * 3.6, 1);
  await expect(page.locator('#tc .stick')).not.toHaveClass(/run/);
  await pullStick(page, 1.5);
  await expect.poll(speed).toBeCloseTo(7, 1);
  await expect(page.locator('#tc .stick')).toHaveClass(/run/);
  await letStickGo(page);
  await expect.poll(speed).toBe(0);
  await expect(page.locator('#tc .stick')).not.toHaveClass(/run/);
  game.expectNoErrors();
});

test('only the buttons that do something are there', async ({ sharedGame: game }, { outputDir }) => {
  const { page } = game;
  await standAlone(game, 'ueli');
  await expect.poll(() => shownButtons(page)).toEqual(['Hüpfen']);
  await page.evaluate(() => {
    window.chooseCharacter('saba');
  });
  await expect.poll(() => shownButtons(page)).toEqual(['Hüpfen', 'Boxen']);
  await page.screenshot({ path: `${outputDir}/../touch-walking.png` });

  await placeCarBeside(game);
  await expect.poll(() => shownButtons(page)).toEqual(['Einsteigen', 'Hüpfen', 'Boxen']);
  await page.screenshot({ path: `${outputDir}/../touch-beside-car.png` });
  await page.locator('#tc .bE').tap();
  await expect.poll(() => shownButtons(page)).toEqual(['Aussteigen', 'Bremse', 'Hupe']);
  await page.screenshot({ path: `${outputDir}/../touch-driving.png` });
  await page.locator('#tc .bE').tap();
  await expect.poll(() => page.evaluate(() => window.drive)).toBe(false);
  game.expectNoErrors();
});

test('the menu opens, closes beside it and has the radio only in the car', async ({ sharedGame: game }, {
  outputDir,
}) => {
  const { page } = game;
  await standAlone(game, 'saba');
  const menu = page.locator('#more');
  const names = () => menu.locator('button:visible').allTextContents();
  await expect(menu).toBeHidden();
  await page.locator('#moreTrigger').tap();
  expect(await names()).toEqual(['Hotspots', expect.stringContaining('Ton'), 'Einstellungen', 'Steuerung']);
  await page.screenshot({ path: `${outputDir}/../touch-menu.png` });
  await page.touchscreen.tap(200, 150);
  await expect(menu).toBeHidden();

  await placeCarBeside(game);
  // The car only moves there with the next picture, before that nobody can get in
  await expect.poll(() => shownButtons(page)).toContain('Einsteigen');
  await page.locator('#tc .bE').tap();
  await page.locator('#moreTrigger').tap();
  await expect(menu.getByText('Radio')).toBeVisible();
  const station = () => page.evaluate(() => window.radio.stationNumber);
  const before = await station();
  await menu.getByText('Radio').tap();
  await expect.poll(station).not.toBe(before);
  await expect(menu, 'stays open to go on').toBeVisible();
  await page.evaluate(() => {
    window.toggleRide();
  });
  await page.locator('#moreTrigger').tap();
  await expect(menu).toBeHidden();
  game.expectNoErrors();
});

test('no button covers the figure, upright and across', async ({ sharedGame: game }, { outputDir }) => {
  const { page } = game;
  const size = page.viewportSize() ?? { width: 0, height: 0 };
  await standAlone(game, 'saba');
  await placeCarBeside(game);
  await expect.poll(() => shownButtons(page)).toHaveLength(3);
  for (const viewport of [size, UPRIGHT]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${outputDir}/../touch-${viewport.width}.png` });
    const covering = await page.evaluate(
      (halfWidth) =>
        [...document.querySelectorAll('#tc .btns button, #tc .stick, #moreTrigger')]
          .filter((control) => {
            const box = control.getBoundingClientRect();
            return (
              box.width > 0 &&
              box.right > innerWidth / 2 - halfWidth * innerHeight &&
              box.left < innerWidth / 2 + halfWidth * innerHeight
            );
          })
          .map((control) => control.className || control.id),
      FIGURE_HALF_WIDTH,
    );
    expect(covering).toEqual([]);
  }
  await page.setViewportSize(size);
  game.expectNoErrors();
});
