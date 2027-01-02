import { expect } from '@playwright/test';
import content from '../../src/content/2027/radio.json' with { type: 'json' };
import texts from '../../src/content/2027/sounds.json' with { type: 'json' };
import { test, type GamePage } from './game-page';

const LISTEN_MS = 1500;
const SILENCE = 1e-4;

/** Loudest sample of one part of the sound within a short time, 0 is silence. */
function loudest(game: GamePage, part: 'master' | 'radioBus'): Promise<number> {
  return game.page.evaluate(
    async ([name, duration]) => {
      const { studio } = window.mixer;
      if (!studio) return 0;
      const ear = new AnalyserNode(studio.context, { fftSize: 8192 });
      studio[name].connect(ear);
      const samples = new Float32Array(ear.fftSize);
      let peak = 0;
      for (const end = performance.now() + duration; performance.now() < end;) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        ear.getFloatTimeDomainData(samples);
        peak = samples.reduce((highest, sample) => Math.max(highest, Math.abs(sample)), peak);
      }
      studio[name].disconnect(ear);
      return peak;
    },
    [part, LISTEN_MS] as const,
  );
}

const contextState = (game: GamePage) => game.page.evaluate(() => window.mixer.studio?.context.state);

const stored = (game: GamePage, key: string) => game.page.evaluate((name) => localStorage.getItem(name), key);

test('the sound can be switched off and on again', async ({ sharedGame: game }) => {
  const button = game.page.locator('#soundTrigger');
  await expect(button).toContainText(texts.texts.on);
  await expect.poll(() => contextState(game)).toBe('running');
  await game.pressMenuButton('#soundTrigger');
  await expect(button).toContainText(texts.texts.off);
  await expect.poll(() => contextState(game)).toBe('suspended');
  expect(await stored(game, 'sangal.ton')).toBe('aus');
  await game.page.keyboard.press('n');
  await expect(button).toContainText(texts.texts.on);
  await expect.poll(() => contextState(game)).toBe('running');
  game.expectNoErrors();
});

test('volume 0 is silent, the usual volume is not', async ({ sharedGame: game }) => {
  expect(await loudest(game, 'master')).toBeGreaterThan(SILENCE);
  const setVolume = async (volume: string) => {
    await game.pressMenuButton('#settingsTrigger');
    await game.page.locator('[data-volume=all]').fill(volume);
    await game.page.locator('#settings .close').click();
    await game.page.waitForTimeout(500);
  };
  await setVolume('0');
  expect(await loudest(game, 'master')).toBeLessThan(SILENCE);
  expect(JSON.parse((await stored(game, 'sangal.laut')) ?? '')).toEqual({ all: 0, sfx: 70, radio: 70 });
  await setVolume('70');
  expect(await loudest(game, 'master')).toBeGreaterThan(SILENCE);
  game.expectNoErrors();
});

test('the key T changes the station in the car', async ({ sharedGame: game }) => {
  const stationNumber = () => game.page.evaluate(() => window.radio.stationNumber);
  await game.page.keyboard.press('t');
  expect(await stationNumber(), 'on foot the key does nothing').toBe(1);
  await game.page.evaluate(() => {
    window.ownCar.x = window.x + 2.5;
    window.ownCar.z = window.z;
    window.toggleRide();
  });
  await expect.poll(() => game.page.evaluate(() => window.radio.isPlaying)).toBe(true);
  for (const expected of [2, 3, 4, 5, 6]) {
    await game.page.keyboard.press('t');
    expect(await stationNumber()).toBe(expected);
    expect(await loudest(game, 'radioBus'), content.stations[expected - 1]?.name).toBeGreaterThan(0.01);
  }
  expect(await stored(game, 'sangal.radio')).toBe('6');
  await game.page.keyboard.press('t');
  await game.page.waitForTimeout(800);
  expect(await loudest(game, 'radioBus'), 'radio off').toBeLessThan(SILENCE);
  await game.page.evaluate(() => {
    window.toggleRide();
  });
  game.expectNoErrors();
});

test('a voice is loaded once, however often it speaks', async ({ sharedGame: game }) => {
  const seconds = await game.page.evaluate(async () => {
    const speak = () => window.sayVoice('breu_tel_1', window.x, window.z, 30);
    return [...(await Promise.all([speak(), speak()])), await speak()];
  });
  for (const length of seconds) expect(length).toBeGreaterThan(0.5);
  const files = await game.page.evaluate(() =>
    performance.getEntriesByType('resource').filter(({ name }) => name.endsWith('breu_tel_1.mp3')),
  );
  expect(files).toHaveLength(1);
  game.expectNoErrors();
});

const requested = (game: GamePage, part: string) =>
  game.page.evaluate(
    (name) => performance.getEntriesByType('resource').filter((entry) => entry.name.includes(name)).length,
    part,
  );

test('recordings are loaded from the game and heard in the car', async ({ sharedGame: game }) => {
  await game.page.evaluate(() => {
    window.ownCar.x = window.x + 2.5;
    window.ownCar.z = window.z;
    window.toggleRide();
  });
  await expect.poll(() => requested(game, 'assets/sounds/2027/car-idle.mp3')).toBe(1);
  expect(await loudest(game, 'master')).toBeGreaterThan(SILENCE);
  await game.page.evaluate(() => {
    window.toggleRide();
  });
  game.expectNoErrors();
});
