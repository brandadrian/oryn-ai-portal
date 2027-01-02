import { expect } from '@playwright/test';
import missionsContent from '../../src/content/2027/missions.json' with { type: 'json' };
import { test, type GamePage } from './game-page';

const { labels } = missionsContent;
const QUIET_PLACE = { x: -100, z: -140 };
const job = (game: GamePage) => game.page.locator('[data-job="trialTraining"]');
const sign = (game: GamePage) => game.page.locator('#mission');
const question = (game: GamePage) => game.page.getByRole('group', { name: /Mitspielen\?/ });

async function openJobs(game: GamePage): Promise<void> {
  await game.page.evaluate(() => {
    window.playerPhone.screen.toggle(false);
    window.playerPhone.screen.toggle(true);
  });
  await game.page.locator('#phone .jobs-app').click();
}

async function start(game: GamePage, way: string): Promise<void> {
  await openJobs(game);
  await job(game).getByRole('button').first().click();
  await job(game).getByText(way).click();
}

test('the phone offers the mission and the signpost leads there', async ({ game }, {
  outputDir,
  project,
}) => {
  const picture = (name: string) =>
    game.page.screenshot({ path: `${outputDir}/../missions-${project.name}-${name}.png` });
  await game.begin();
  await game.jumpTo(QUIET_PLACE);
  await openJobs(game);
  await expect(job(game)).toContainText('Tranquillo Barnetta');
  await expect(job(game)).toContainText(labels.open);
  await picture('jobs');
  await job(game).getByText(labels.start).click();
  await expect(job(game)).toContainText(labels.question);
  await picture('way');
  await job(game).getByText(labels.walk).click();
  await expect(game.page.locator('#phone')).not.toHaveClass(/open/);
  await expect(sign(game)).toContainText('Gang is Espenmoos');
  await expect(sign(game)).toContainText(/Espenmoos \d/);
  await picture('signpost');
  expect(await game.page.evaluate(() => window.missions.target !== null)).toBe(true);

  await game.page.reload();
  await game.waitUntilRunning();
  if (await game.isOnStartScreen()) await game.begin();
  await expect(sign(game), 'the mission goes on after a reload').toContainText('Gang is Espenmoos');

  await openJobs(game);
  await expect(job(game)).toContainText(labels.running);
  await job(game).getByText(labels.stop).click();
  await expect(job(game)).toContainText(labels.open);
  await expect(sign(game)).toBeHidden();
});

test.slow();

test('three goals finish the mission, «Aufhören» leaves it open', async ({ game }, {
  outputDir,
  project,
}) => {
  const isPhone = Boolean(project.use.hasTouch);
  const { page } = game;
  const picture = (name: string) =>
    page.screenshot({ path: `${outputDir}/../missions-${project.name}-${name}.png` });
  const shooting = page.locator('#shooting');
  await game.begin();
  await start(game, labels.direct);
  await expect(question(game)).toBeVisible({ timeout: 30_000 });
  await picture('arrived');
  await question(game).getByText('Ja').click();
  await expect(shooting).toBeVisible();
  await expect(sign(game)).toContainText('0 von 3 Goal');
  await page.getByText('Aufhören').click();
  await expect(shooting).toBeHidden();
  await expect(sign(game)).toBeHidden();
  await openJobs(game);
  await expect(job(game)).toContainText(labels.open);

  await start(game, labels.direct);
  await question(game).getByText('Ja').click({ timeout: 30_000 });
  // Nearly every shot into the upper corner is a goal
  const corner = await page.evaluate(() => {
    const { frame } = window.footballTraining;
    const { x, z } = frame.toWorld({ x: 3.2, z: 0 });
    const ground = window.ground(frame.origin.x, frame.origin.z);
    const point = window.C.position
      .clone()
      .set(x, ground + 2.1, z)
      .project(window.C);
    return [((point.x + 1) / 2) * innerWidth, ((1 - point.y) / 2) * innerHeight] as const;
  });
  await expect(async () => {
    if (isPhone) await page.touchscreen.tap(...corner);
    else await page.mouse.click(...corner);
    await expect(sign(game)).toContainText('2 von 3 Goal', { timeout: 500 });
  }).toPass({ timeout: 90_000 });
  await picture('score');
  await expect(async () => {
    if (await shooting.isVisible()) {
      if (isPhone) await page.touchscreen.tap(...corner);
      else await page.mouse.click(...corner);
    }
    await expect(sign(game)).toBeHidden({ timeout: 500 });
  }).toPass({ timeout: 60_000 });
  await picture('done');
  await expect(shooting, 'the normal game goes on by itself').toBeHidden({ timeout: 8000 });
  await openJobs(game);
  await expect(job(game)).toContainText(labels.done);
  await expect(job(game)).toContainText(labels.again);
  await picture('tick');
});
