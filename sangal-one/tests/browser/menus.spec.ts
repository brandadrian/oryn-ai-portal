import { expect, type Locator } from '@playwright/test';
import { test } from './game-page';

interface Box {
  name: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const boxesOf = (elements: Locator): Promise<Box[]> =>
  elements.evaluateAll((found) =>
    found
      .filter((element) => element.checkVisibility())
      .map((element) => {
        const { left, top, right, bottom } = element.getBoundingClientRect();
        return { name: element.textContent, left, top, right, bottom };
      }),
  );

const overlap = (one: Box, other: Box): boolean =>
  one.left < other.right - 1 &&
  other.left < one.right - 1 &&
  one.top < other.bottom - 1 &&
  other.top < one.bottom - 1;

test('the settings show every control at its own place', async ({ sharedGame: game }, { outputDir }) => {
  await game.page.locator('#settingsTrigger').click();
  const panel = game.page.locator('#settings');
  await expect(panel).toBeVisible();
  const controls = await boxesOf(panel.locator('button, input, h3, article p:not(:has(button))'));
  await game.page.screenshot({ path: `${outputDir}/../settings.png` });
  expect(controls.length).toBeGreaterThan(8);
  const collisions = controls.flatMap((one, index) =>
    controls
      .slice(index + 1)
      .filter((other) => overlap(one, other))
      .map((other) => `«${one.name}» covers «${other.name}»`),
  );
  expect(collisions).toEqual([]);
  await panel.locator('.close').click();
  await expect(panel).toBeHidden();
  game.expectNoErrors();
});
