import { expect, test } from 'vitest';
import content from '../../src/content/2027/sounds.json';
import { playBells, playBird } from '../../src/domain/audio/city-sounds';
import { HORN_BLASTS, playBump, playFootstep, playHorn } from '../../src/domain/audio/effects';
import { engineSound, forVehicle, rollingVolume, squealVolume } from '../../src/domain/audio/engine-sound';
import { createRandom, createRecorder } from './audio-recorder';

const CAR = { topSpeed: 40, tone: 1 };

test.each([
  { kind: 'bus', horn: [185, 233], gears: 4 },
  { kind: 'eigen', horn: [392, 494], gears: 5 },
])('$kind has its horn and its gears', ({ kind, horn, gears }) => {
  expect(forVehicle(content.horns, kind)).toEqual(horn);
  expect(forVehicle(content.gears, kind)).toBe(gears);
});

test('the engine idles below walking pace and gets higher within a gear', () => {
  const idle = engineSound(CAR, 5, 0.2, 0, 1);
  expect(idle.hertz).toBeCloseTo(38 * 1.05, 6);
  expect(engineSound(CAR, 5, 6, 0, 1).hertz).toBeGreaterThan(engineSound(CAR, 5, 2, 0, 1).hertz);
});

test('shifting into the next gear lowers the tone', () => {
  expect(engineSound(CAR, 5, 8.1, 0, 1).hertz).toBeLessThan(engineSound(CAR, 5, 7.9, 0, 1).hertz);
});

test('the engine sounds the same backwards', () => {
  expect(engineSound(CAR, 5, -6, 0, 1)).toEqual(engineSound(CAR, 5, 6, 0, 1));
});

test.each([
  { slide: 1.5, expected: 0 },
  { slide: -2.6, expected: 0.03 },
  { slide: 20, expected: 0.06 },
])('tyres at $slide m/s sideways have volume $expected', ({ slide, expected }) => {
  expect(squealVolume(slide)).toBeCloseTo(expected, 6);
});

test('rolling gets louder up to a limit', () => {
  expect(rollingVolume(-10)).toBeCloseTo(0.02, 6);
  expect(rollingVolume(50)).toBe(0.03);
});

test('the own horn is longer and louder, one far away is left out', () => {
  const [own, near, far] = [createRecorder(), createRecorder(), createRecorder()];
  playHorn(own, [392, 494], 1, 'own');
  playHorn(near, [392, 494], 1, 0.5);
  playHorn(far, [392, 494], 1, 0.01);
  expect(own.tones).toHaveLength(4);
  expect(own.tones[0]).toMatchObject({ hertz: 392, seconds: 0.42, volume: 0.08 });
  expect(near.tones[0]).toMatchObject({ seconds: 0.18, volume: 0.075 });
  expect(far.tones).toHaveLength(0);
});

test('a car honks twice and short, the bus once and long (FR-121)', () => {
  const [car, bus] = [createRecorder(), createRecorder()];
  playHorn(car, [392], 1, 1, HORN_BLASTS.usual);
  playHorn(bus, [185], 1, 1, HORN_BLASTS.bus);
  expect(car.tones.map(({ at }) => at)).toEqual([1, 1, 1.28, 1.28]);
  expect(bus.tones.map(({ seconds }) => seconds)).toEqual([1, 1]);
});

test('a hard bump is louder than a soft one, up to a limit', () => {
  const volumes = [0, 6, 12, 40].map((speed) => {
    const recorder = createRecorder();
    playBump(recorder, speed, 0);
    return recorder.bursts[0]?.volume ?? 0;
  });
  expect(volumes.map((volume) => Number(volume.toFixed(6)))).toEqual([0.2, 0.4, 0.6, 0.6]);
});

test('bells ring six to ten times and then rest for at least forty seconds', () => {
  for (let seed = 1; seed < 20; seed++) {
    const recorder = createRecorder();
    const next = playBells(recorder, content.churchBells, 50, 100, createRandom(seed * 7919));
    const strokes = recorder.bursts.length;
    expect(strokes).toBeGreaterThanOrEqual(6);
    expect(strokes).toBeLessThanOrEqual(10);
    expect(recorder.tones).toHaveLength(strokes * 7);
    expect(next).toBeGreaterThanOrEqual(100 + strokes * 1.5 + 40);
  }
});

test('birds and steps stay quiet', () => {
  const recorder = createRecorder();
  playBird(recorder, 0, createRandom());
  playFootstep(recorder, 1, 0, createRandom());
  expect(Math.max(...recorder.tones.map(({ volume }) => volume))).toBeLessThanOrEqual(0.016);
  expect(Math.max(...recorder.bursts.map(({ volume }) => volume))).toBeCloseTo(0.1, 6);
});
