import { expect } from '@playwright/test';
import mustardContent from '../../src/content/2027/mustard.json' with { type: 'json' };
import { test, type GamePage } from './game-page';

const { guest, lines, question, stands } = mustardContent;
const CHASE_ENDS_MS = 90_000;

async function goToCounter(game: GamePage, stand: number): Promise<void> {
  const counter = await game.page.evaluate((index) => window.mustard.stands[index]?.counter, stand);
  if (!counter) throw new Error(`There is no stand ${stand}`);
  await game.jumpTo(counter);
  const { x, z } = stands[stand] ?? counter;
  await game.page.evaluate(
    ([standX, standZ]) => {
      window.a = Math.atan2(standX - window.x, window.z - standZ);
    },
    [x, z] as const,
  );
}

const order = (game: GamePage, text: string) => game.page.locator('button', { hasText: text }).click();
const chaser = (game: GamePage) => game.page.evaluate(() => window.mustard.chaser?.state ?? null);
/** One of these sentences stands in a speech bubble. */
const bubbleWith = (game: GamePage, sentences: readonly string[]) =>
  game.page
    .locator('.bubble')
    .filter({ hasText: new RegExp(sentences.map((text) => text.replace(/[.?]/g, '\\$&')).join('|')) });

for (const [index, { name, butcher }] of stands.entries()) {
  test(`${name} asks at the stand of ${butcher}`, async ({ sharedGame: game }, { outputDir }) => {
    await goToCounter(game, index);
    await expect(bubbleWith(game, lines.calling)).toBeVisible({ timeout: 8000 });
    await game.page.screenshot({ path: `${outputDir}/../trudi-stand-${index}.png` });
    game.expectNoErrors();
  });
}

test('Walti asks for sausages and Trudi answers', async ({ sharedGame: game }, { outputDir }) => {
  await goToCounter(game, 0);
  await expect(bubbleWith(game, [guest.lines.call])).toBeVisible({ timeout: 8000 });
  await expect(bubbleWith(game, [guest.lines.reply])).toBeVisible({ timeout: 8000 });
  await game.page.screenshot({ path: `${outputDir}/../walti.png` });
  game.expectNoErrors();
});

test('she sells without mustard and stays at the grill', async ({ sharedGame: game }) => {
  await goToCounter(game, 0);
  await order(game, question.plain.text);
  await expect(bubbleWith(game, [...lines.sold, ...lines.praise])).toBeVisible({ timeout: 4000 });
  expect(await chaser(game)).toBeNull();
  game.expectNoErrors();
});

test('she runs after whoever wants mustard, gives up and goes back', async ({ sharedGame: game }, info) => {
  test.setTimeout(CHASE_ENDS_MS + 60_000);
  await goToCounter(game, 1);
  await order(game, question.mustard.text);
  await expect.poll(() => chaser(game)).toBe('notice');
  await expect(bubbleWith(game, lines.noticed)).toBeVisible();
  await expect.poll(() => chaser(game), { timeout: 5000 }).toBe('chase');
  await expect.poll(() => distanceToChaser(game), { timeout: 10_000 }).toBeLessThan(2);
  await game.page.evaluate(() => {
    const { chaser: trudi } = window.mustard;
    if (trudi) window.a = Math.atan2(trudi.x - window.x, window.z - trudi.z);
  });
  await game.page.waitForTimeout(600);
  await game.page.screenshot({ path: `${info.outputDir}/../trudi-chase.png` });
  await expect.poll(() => chaser(game), { timeout: CHASE_ENDS_MS }).toBeNull();
  await expect(game.page.locator('button', { hasText: question.plain.text })).toBeVisible({
    timeout: 10_000,
  });
  game.expectNoErrors();
});

function distanceToChaser(game: GamePage): Promise<number> {
  return game.page.evaluate(() => {
    const { chaser: trudi } = window.mustard;
    return trudi ? Math.hypot(trudi.x - window.x, trudi.z - window.z) : Infinity;
  });
}
