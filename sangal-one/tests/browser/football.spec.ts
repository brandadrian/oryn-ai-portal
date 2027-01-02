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

const question = (game: GamePage) => game.page.getByRole('group', { name: /Mitspielen\?/ });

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
  await expect(question(game)).toContainText('Tranquillo Barnetta: «Mitspielen?»');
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

/** Where a place of the training area is on the screen. */
const onScreen = (game: GamePage, place: { x: number; y: number }) =>
  game.page.evaluate(({ x, y }) => {
    const { frame } = window.footballTraining;
    const { x: east, z: south } = frame.toWorld({ x, z: 0 });
    const ground = window.ground(frame.origin.x, frame.origin.z);
    const point = window.C.position
      .clone()
      .set(east, ground + y, south)
      .project(window.C);
    return { x: ((point.x + 1) / 2) * innerWidth, y: ((1 - point.y) / 2) * innerHeight };
  }, place);

const cameraPlace = (game: GamePage) =>
  game.page.evaluate(() => [...window.C.position.toArray(), window.C.rotation.y, window.C.fov]);

const waitForBall = (game: GamePage) =>
  expect
    .poll(() => game.page.evaluate(() => window.footballTraining.training.canShoot), { timeout: 6000 })
    .toBe(true);

/** All other controls are away. */
async function expectOnlyTheShot({ page }: GamePage): Promise<void> {
  for (const hidden of ['#map', '#phoneTrigger', '#help', '#tc .stick', '#guideTrigger', '#soundTrigger'])
    await expect(page.locator(hidden)).toBeHidden();
}

async function expectWalking({ page }: GamePage): Promise<void> {
  const place = await page.evaluate(() => [window.x, window.z]);
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyS');
  expect(await page.evaluate(() => [window.x, window.z]), 'the player walks again').not.toEqual(place);
}

async function shots(game: GamePage): Promise<number> {
  const { goal, save, miss } = await tally(game);
  return goal + save + miss;
}

test('after «Ja» one fixed view to aim and shoot, «Aufhören» ends it', async ({ sharedGame: game }, {
  outputDir,
  project,
}) => {
  const isPhone = Boolean(project.use.hasTouch);
  const { page } = game;
  const picture = (name: string) =>
    page.screenshot({ path: `${outputDir}/../football-${project.name}-${name}.png` });
  await game.jumpTo(HOTSPOT);
  await stand(game, { x: 6, z: 16 }, { x: 0, z: 0 });
  await expect(question(game)).toBeVisible();
  const usualAngle = (await cameraPlace(game)).at(-1);
  if (isPhone) await question(game).getByText('Ja').click();
  else await page.keyboard.press('KeyJ');
  await waitForBall(game);
  await expectOnlyTheShot(game);
  const before = { camera: await cameraPlace(game), shots: await shots(game), tally: await tally(game) };
  await picture('ready');

  const corner = { x: -2.9, y: 1.7 };
  const point = await onScreen(game, corner);
  if (isPhone) await page.touchscreen.tap(point.x, point.y);
  else {
    await page.mouse.move(point.x, point.y);
    await picture('aim');
    expect((await tally(game)).shot).toBe(before.tally.shot);
    await page.mouse.click(point.x, point.y);
  }
  const target = await page.evaluate(() => window.footballTraining.round.target);
  expect(target?.x).toBeCloseTo(corner.x, 1);
  expect(target?.y).toBeCloseTo(corner.y, 1);
  await page.waitForTimeout(650);
  await picture('shot');
  await expect.poll(() => shots(game)).toBe(before.shots + 1);
  await expect(page.locator('#shooting .result')).toHaveText(/Goal!|Gehalten!|Pfosten!/);
  await picture('result');
  await waitForBall(game);

  await page.keyboard.down('KeyW');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('KeyW');
  const moved = await page.evaluate(() => window.footballTraining.round.target);
  expect(moved?.x).toBeGreaterThan(corner.x + 0.8);
  await page.keyboard.press('Space');
  await expect.poll(() => shots(game)).toBe(before.shots + 2);
  expect(await cameraPlace(game), 'the camera does not move').toEqual(before.camera);

  // Arrow up aims here, it does not take the phone out
  await page.keyboard.press('ArrowUp');
  expect(await page.evaluate(() => window.playerPhone.screen.isOpen)).toBe(false);

  if (isPhone) await page.getByText('Aufhören').tap();
  else await page.keyboard.press('Escape');
  await expect(page.locator('#shooting')).toBeHidden();
  await expect(page.locator('#map')).toBeVisible();
  await expect(page.locator('#tc .stick')).toBeVisible({ visible: isPhone });
  expect((await cameraPlace(game)).at(-1)).toBe(usualAngle);
  await expectWalking(game);
  await expect(question(game), 'once per visit').toBeHidden();
  await leave(game);
  game.expectNoErrors();
});

test('the goal fits into the picture of an upright phone', async ({ sharedGame: game }, {
  outputDir,
  project,
}) => {
  test.skip(!project.use.hasTouch);
  const { page } = game;
  const usual = page.viewportSize() ?? { width: 844, height: 390 };
  await page.setViewportSize({ width: 390, height: 844 });
  await game.jumpTo(HOTSPOT);
  await stand(game, { x: 6, z: 16 }, { x: 0, z: 0 });
  await expect(question(game)).toBeVisible();
  await page.screenshot({ path: `${outputDir}/../football-upright-question.png` });
  await question(game).getByText('Ja').click();
  await waitForBall(game);
  for (const side of [-3.66, 3.66]) {
    const post = await onScreen(game, { x: side, y: 1.2 });
    expect(post.x).toBeGreaterThan(10);
    expect(post.x).toBeLessThan(380);
  }
  await page.screenshot({ path: `${outputDir}/../football-upright-ready.png` });
  const middle = await onScreen(game, { x: 0, y: 1 });
  const before = await shots(game);
  await page.touchscreen.tap(middle.x, middle.y);
  await expect.poll(() => shots(game)).toBe(before + 1);
  await page.screenshot({ path: `${outputDir}/../football-upright-result.png` });
  await page.getByText('Aufhören').tap();
  await expect(page.locator('#shooting')).toBeHidden();
  await leave(game);
  await page.setViewportSize(usual);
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
