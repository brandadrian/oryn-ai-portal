import { expect } from '@playwright/test';
import missionsContent from '../../src/content/2027/missions.json' with { type: 'json' };
import { test, type GamePage } from './game-page';

const { labels } = missionsContent;
const QUIET_PLACE = { x: -100, z: -140 };
const job = (game: GamePage) => game.page.locator('[data-job="trialTraining"]');
const sign = (game: GamePage) => game.page.locator('#mission');
const question = (game: GamePage) => game.page.getByRole('group', { name: 'Mitspielen?' });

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

test('three goals finish the mission, walking away leaves it open', async ({ game }, {
  outputDir,
  project,
}) => {
  const isPhone = Boolean(project.use.hasTouch);
  const picture = (name: string) =>
    game.page.screenshot({ path: `${outputDir}/../missions-${project.name}-${name}.png` });
  await game.begin();
  await start(game, labels.direct);
  await expect(question(game)).toBeVisible({ timeout: 30_000 });
  await picture('arrived');
  await question(game).getByText('Ja').click();
  await expect(sign(game)).toContainText('0 Tore, 0 von 5 Zuspiel');
  await expect(game.page.locator('#shoot')).toBeVisible({ timeout: 10_000 });
  await expect(sign(game)).toContainText('0 Tore, 1 von 5 Zuspiel');
  await picture('score');

  await game.page.evaluate(() => {
    const away = window.footballTraining.frame.toWorld({ x: 0, z: 62 });
    Object.assign(window, { x: away.x, z: away.z });
  });
  await expect(sign(game)).toBeHidden();
  await openJobs(game);
  await expect(job(game)).toContainText(labels.open);

  await start(game, labels.direct);
  await question(game).getByText('Ja').click({ timeout: 30_000 });
  await game.page.evaluate(() => {
    window.missions.log.countHit('football');
    window.missions.log.countHit('football');
  });
  await expect(sign(game)).toContainText('2 Tore');
  const shoot = game.page.locator('#shoot');
  // About every second shot is a goal
  await expect(async () => {
    if (await shoot.isVisible()) {
      if (isPhone) await shoot.tap();
      else await game.page.keyboard.press('Space');
    }
    await expect(sign(game)).toBeHidden({ timeout: 500 });
  }).toPass({ timeout: 120_000 });
  await picture('done');
  await openJobs(game);
  await expect(job(game)).toContainText(labels.done);
  await expect(job(game)).toContainText(labels.again);
  await picture('tick');
});
