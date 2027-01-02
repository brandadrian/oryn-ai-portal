import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/street-musicians.json';
import voices from '../../src/content/2027/voices.json';
import { schemas } from '../../src/content/schemas';
import { hertzOf, playTune } from '../../src/domain/music/tune';
import { musicLoudness, MusicianRules, type MusicianView } from '../../src/domain/people/musician';

const musicians = schemas['street-musicians'].parse(content);
const STEP = 0.1;

function createRules() {
  const said: string[] = [];
  const rules = new MusicianRules([20, 10], 5, (line) => said.push(line));
  const run = (seconds: number, over: Partial<MusicianView> = {}) => {
    for (let i = 0; i < Math.round(seconds / STEP); i++)
      rules.step(STEP, { distance: 50, canSpeak: true, ...over });
  };
  return { rules, said, run };
}

describe('street musician', () => {
  test('plays the tunes in turn with a pause', () => {
    const { rules, run } = createRules();
    run(21);
    expect(rules.isPlaying).toBe(false);
    run(5);
    expect([rules.isPlaying, rules.tune]).toEqual([true, 1]);
    run(16);
    expect([rules.isPlaying, rules.tune]).toEqual([true, 0]);
  });

  test('greets once per visit who stays 3 seconds', () => {
    const { said, run } = createRules();
    run(2, { distance: 3 });
    expect(said).toEqual([]);
    run(2, { distance: 3 });
    run(2, { distance: 20 });
    run(5, { distance: 3 });
    expect(said).toEqual(['near']);
    run(1, { distance: 40 });
    run(4, { distance: 3 });
    expect(said).toEqual(['near', 'near']);
  });

  test('waits while somebody else speaks', () => {
    const { said, run } = createRules();
    run(5, { distance: 3, canSpeak: false });
    expect(said).toEqual([]);
    run(0.2, { distance: 3 });
    expect(said).toEqual(['near']);
  });

  test('thanks who heard a whole tune, not who came in the middle', () => {
    const { said, run } = createRules();
    run(21, { distance: 6 });
    expect(said).toEqual([]);
    run(16, { distance: 6 });
    expect(said).toEqual(['tuneEnd']);
  });

  test('is full nearby, silent from 35 m and quieter under the radio', () => {
    expect(musicLoudness(2, false)).toBe(1);
    expect(musicLoudness(20, false)).toBeCloseTo(0.25);
    expect(musicLoudness(35, false)).toBe(0);
    expect(musicLoudness(2, true)).toBeLessThan(0.5);
  });

  test('another musician is only another entry', () => {
    const [first] = musicians;
    expect(schemas['street-musicians'].parse([first, { ...first, name: 'Vreni', x: 10 }])).toHaveLength(2);
  });

  test('has a recording for every line', () => {
    const lines = musicians.flatMap((musician) => Object.values(musician.lines));
    for (const line of lines) expect(voices).toHaveProperty([line]);
  });
});

describe('tunes', () => {
  test('knows the pitch of a note', () => {
    expect(hertzOf('A4')).toBe(440);
    expect(hertzOf('A3')).toBe(220);
    expect(hertzOf('C#5')).toBeCloseTo(554.37, 1);
  });

  test('every bar has a chord and the bars have the same length', () => {
    for (const { melody, chords, title } of musicians.flatMap((musician) => musician.tunes)) {
      if (!chords) continue;
      const lengths = melody.split('|').map((bar) =>
        bar
          .trim()
          .split(/\s+/)
          .reduce((sum, note) => sum + Number(note.split('/')[1]), 0),
      );
      expect(chords.trim().split(/\s+/), title).toHaveLength(lengths.length);
      // The first bar may be a pick-up
      const whole = lengths.length > 1 && lengths[0] === 2 ? lengths.slice(1) : lengths;
      expect(new Set(whole).size, title).toBe(1);
    }
  });

  test('the foot taps the groups of each bar, and one musician plays in sevens', () => {
    const tapped = musicians.flatMap((musician) => musician.tunes).filter((tune) => tune.taps);
    for (const { melody, taps = '', title } of tapped) {
      const bar = taps.split(',').reduce((sum, length) => sum + Number(length), 0);
      for (const notes of melody.split('|'))
        expect(
          notes
            .trim()
            .split(/\s+/)
            .reduce((sum, note) => sum + Number(note.split('/')[1]), 0),
          title,
        ).toBe(bar);
    }
    expect(tapped.some((tune) => tune.taps === '4,4,6')).toBe(true);
  });

  test('two musicians are never heard at the same time', () => {
    for (const [index, first] of musicians.entries())
      for (const second of musicians.slice(index + 1))
        expect(Math.hypot(first.x - second.x, first.z - second.z)).toBeGreaterThan(70);
  });

  test('a tune starts its sounds in order and lasts a while', () => {
    for (const tune of musicians.flatMap((musician) => musician.tunes)) {
      const { notes, seconds } = playTune(tune);
      expect(seconds).toBeGreaterThan(20);
      expect(seconds).toBeLessThan(90);
      expect(notes.map((note) => note.at)).toEqual(
        notes.map((note) => note.at).sort((first, second) => first - second),
      );
    }
  });
});
