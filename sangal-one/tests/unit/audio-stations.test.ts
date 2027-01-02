import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/radio.json';
import { radio } from '../../src/content/schemas/radio';
import { readScore } from '../../src/domain/audio/notes';
import { Programme } from '../../src/domain/audio/programme';
import { nextStation, readStation } from '../../src/domain/audio/stations';
import { createRandom, createRecorder } from './audio-recorder';

const { stations } = radio.parse(content);
const START = 10;

function record(station: (typeof stations)[number], seconds: number, seed = 1) {
  const dry = createRecorder();
  const echo = createRecorder();
  const programme = new Programme(station, { dry, echo }, START, createRandom(seed));
  for (let now = START; now < START + seconds; now += 0.07) programme.playAhead(now, 0.3);
  return { dry, echo };
}

test('the key goes through all six stations, then off', () => {
  const visited = [1];
  for (let i = 0; i < 7; i++) visited.push(nextStation(visited.at(-1) ?? 0, stations.length));
  expect(visited).toEqual([1, 2, 3, 4, 5, 6, 0, 1]);
});

test.each([
  { stored: null, expected: 1 },
  { stored: '0', expected: 0 },
  { stored: '6', expected: 6 },
  { stored: '7', expected: 1 },
  { stored: '3', expected: 3 },
  { stored: '-1', expected: 1 },
  { stored: '1.5', expected: 1 },
  { stored: 'abc', expected: 1 },
  { stored: '', expected: 0 },
])('stored station $stored becomes $expected', ({ stored, expected }) => {
  expect(readStation(stored, 6)).toBe(expected);
});

describe.each(stations)('$name', (station) => {
  const stepSeconds = 60 / station.bpm / station.stepsPerBeat;

  test('plays on the steps of its tempo', () => {
    const { dry } = record(station, 20);
    const kicksOrBass = dry.tones.filter(({ hertz }) => hertz < 140).map(({ at }) => at);
    expect(kicksOrBass.length).toBeGreaterThan(10);
    for (const at of kicksOrBass) {
      const steps = (at - START) / stepSeconds;
      const swung = steps - (station.swing ?? 0);
      const offGrid = Math.min(Math.abs(steps - Math.round(steps)), Math.abs(swung - Math.round(swung)));
      expect(offGrid).toBeLessThan(1e-6);
    }
  });

  test('has only sounds that the sound card can play', () => {
    const { dry, echo } = record(station, 60);
    for (const { hertz, seconds, volume } of [...dry.tones, ...echo.tones, ...dry.bursts, ...echo.bursts]) {
      expect(hertz).toBeGreaterThan(20);
      expect(hertz).toBeLessThan(10_000);
      expect(seconds).toBeGreaterThan(0);
      expect(volume).toBeGreaterThan(0);
      expect(volume).toBeLessThan(0.6);
    }
  });
});

test.each(stations.filter(({ style }) => style === 'house' || style === 'lofi'))(
  '$name makes up a different tune each time',
  (station) => {
    expect(record(station, 30, 1).echo.tones).not.toEqual(record(station, 30, 2).echo.tones);
  },
);

test.each(stations.flatMap((station) => ('song' in station ? [station] : [])))(
  'every bar of $name is full',
  ({ song, stepsPerBar }) => {
    for (const { bars, repeat = {} } of Object.values(song.sections)) {
      for (const bar of [...bars, ...Object.values(repeat)]) {
        // A rest at the end leaves no note, a marker note shows where the bar ends
        const end = readScore(`${bar.replace('C:', '')} a4`).at(-1)?.at;
        expect(end, bar).toBe(stepsPerBar);
      }
    }
  },
);

test('after a long interruption the music goes on without catching up', () => {
  const [station] = stations;
  if (!station) throw new Error('no station');
  const dry = createRecorder();
  const programme = new Programme(station, { dry, echo: createRecorder() }, START, createRandom());
  programme.playAhead(START + 60, 0.3);
  expect(Math.min(...dry.tones.map(({ at }) => at))).toBeCloseTo(START + 60.05, 6);
});
