import { expect } from '@playwright/test';
import { test, type GamePage } from './game-page';

const HOTSPOT = { x: 1454, z: -1475 };

/** Puts the player at a place of the training area, looking at another one. */
async function stand(game: GamePage, place: { x: number; z: number }, lookAt: { x: number; z: number }) {
  await game.page.evaluate(
    ([from, to]) => {
      const { frame } = window.footballTraining;
      const start = frame.toWorld(from);
      const end = frame.toWorld(to);
      Object.assign(window, { x: start.x, z: start.z });
      window.a = Math.atan2(end.x - start.x, start.z - end.z);
    },
    [place, lookAt] as const,
  );
}

const question = (game: GamePage) => game.page.getByRole('group', { name: 'Mitspielen?' });

/** Walks away, so that the next visit begins with the question again. */
async function leave(game: GamePage): Promise<void> {
  await stand(game, { x: 0, z: 62 }, { x: 0, z: 90 });
  await expect.poll(() => game.page.evaluate(() => window.footballTraining.invitation.state)).toBe('apart');
}

const tally = (game: GamePage) => game.page.evaluate(() => ({ ...window.footballTraining.training.tally }));

test('the two practise in sight of the hotspot', async ({ sharedGame: game }, { outputDir, project }) => {
  await game.jumpTo(HOTSPOT);
  await game.page.evaluate(() => {
    window.a = Math.atan2(1500 - 1454, 1478 - 1475);
  });
  await expect.poll(() => game.page.evaluate(() => window.footballTraining.isActive)).toBe(true);
  await game.page.waitForTimeout(1500);
  await game.page.screenshot({ path: `${outputDir}/../football-${project.name}-hotspot.png` });
  game.expectNoErrors();
});

test('asks once per visit, after «Nein» nobody passes to the player', async ({ sharedGame: game }, {
  outputDir,
  project,
}) => {
  await game.jumpTo(HOTSPOT);
  await stand(game, { x: 6, z: 16 }, { x: 0, z: 0 });
  await expect(question(game)).toBeVisible();
  await expect(question(game)).toContainText('Mitspielen?');
  await game.page.screenshot({ path: `${outputDir}/../football-${project.name}-question.png` });
  await question(game).getByText('Nein').click();
  await expect(question(game)).toBeHidden();
  const before = await tally(game);
  await game.page.waitForTimeout(8000);
  expect((await tally(game)).passToPlayer).toBe(before.passToPlayer);
  await expect(question(game)).toBeHidden();
  await leave(game);
  game.expectNoErrors();
});

test('after «Ja» one button is enough to shoot', async ({ sharedGame: game }, { outputDir, project }) => {
  const isPhone = Boolean(project.use.hasTouch);
  const button = game.page.locator('#shoot');
  await game.jumpTo(HOTSPOT);
  await stand(game, { x: 6, z: 16 }, { x: 0, z: 0 });
  if (isPhone) await question(game).getByText('Ja').click();
  else await game.page.keyboard.press('KeyJ');
  await expect.poll(async () => (await tally(game)).passToPlayer, { timeout: 5000 }).toBeGreaterThan(0);
  const before = await tally(game);
  const distance = await game.page.evaluate(() => {
    const { x, z } = window.footballTraining.frame.toWorld({ x: 0, z: 0 });
    return Math.hypot(window.x - x, window.z - z);
  });
  expect(distance).toBeGreaterThan(12);
  expect(distance).toBeLessThan(16);
  await expect(button).toBeVisible({ timeout: 8000 });
  await expect(game.page.locator('#tc .bS')).toBeHidden();
  await expect(game.page.locator('#tc .stick')).toBeVisible({ visible: isPhone });
  await game.page.screenshot({ path: `${outputDir}/../football-${project.name}-ball.png` });
  await game.page.waitForTimeout(3000);
  expect((await tally(game)).shot, 'the ball waits').toBe(before.shot);
  if (isPhone) await button.tap();
  else await game.page.keyboard.press('Space');
  await expect(button).toBeHidden();
  await game.page.screenshot({ path: `${outputDir}/../football-${project.name}-shot.png` });
  await expect
    .poll(
      async () => {
        const { goal, save, miss } = await tally(game);
        return goal + save + miss;
      },
      { timeout: 10_000 },
    )
    .toBe(before.goal + before.save + before.miss + 1);
  await expect(button, 'the next pass comes').toBeVisible({ timeout: 15_000 });
  await leave(game);
  await expect(button).toBeHidden();
  await expect(game.page.locator('#tc .bS')).toBeVisible({ visible: isPhone });
  game.expectNoErrors();
});

test('nobody walks through the goal', async ({ sharedGame: game }) => {
  await game.jumpTo(HOTSPOT);
  await stand(game, { x: 2, z: -4 }, { x: 2, z: 5 });
  const isBlocked = await game.page.evaluate(() => {
    const { x, z } = window.footballTraining.frame.toWorld({ x: 2, z: -2.1 });
    return window.blocked(x, z);
  });
  expect(isBlocked).toBe(true);
});

test('far away the training rests', async ({ sharedGame: game }) => {
  await game.jumpTo({ x: -100, z: -140 });
  await expect.poll(() => game.page.evaluate(() => window.footballTraining.isActive)).toBe(false);
  game.expectNoErrors();
});
