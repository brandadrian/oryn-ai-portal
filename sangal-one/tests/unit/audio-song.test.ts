import { expect, test } from 'vitest';
import { Melody, nearestChordNote } from '../../src/domain/audio/melody';
import { Song } from '../../src/domain/audio/song';
import { createRandom } from './audio-recorder';

const song = new Song({
  scale: [0, 2, 4, 5, 7, 9, 11],
  order: ['A', 'A', 'B'],
  chords: { c: { root: 0, steps: [0, 4, 7] }, g: { root: 7, steps: [0, 4, 7] } },
  sections: {
    A: { chords: 'c g', bars: ['c5/4', 'C:g5/4'], repeat: { 1: 'b4/4' } },
    B: { chords: 'c', bars: ['e5/4'] },
  },
});

test.each([
  { bar: 0, note: 72, isForClarinet: false, isRepeat: false },
  { bar: 1, note: 79, isForClarinet: true, isRepeat: false },
  { bar: 2, note: 72, isForClarinet: false, isRepeat: true },
  { bar: 3, note: 71, isForClarinet: false, isRepeat: true },
  { bar: 4, note: 76, isForClarinet: false, isRepeat: false },
])('bar $bar plays note $note', ({ bar, note, isForClarinet, isRepeat }) => {
  const played = song.barAt(bar);
  expect(played.notes[0]?.note).toBe(note);
  expect(played).toMatchObject({ isForClarinet, isRepeat });
});

test('the third round is a whole tone higher, then the first key comes back', () => {
  expect([0, 5, 10, 15].map((bar) => song.barAt(bar).shift)).toEqual([0, 0, 2, 0]);
});

test('a section without a chord is reported', () => {
  const broken = { scale: [0], order: ['X'], chords: {}, sections: {} };
  expect(() => new Song(broken)).toThrow('no section X');
});

test.each([
  { note: 61, chord: [60, 64, 67], expected: 60 },
  { note: 75, chord: [60, 64, 67], expected: 76 },
  { note: 62, chord: [60, 64, 67], expected: 60 },
  { note: 60, chord: [60, 64, 67], expected: 60 },
  { note: 63, chord: [60, 64, 67], expected: 64 },
  { note: 59, chord: [60, 64, 67], expected: 60 },
  { note: 67, chord: [60, 64, 67], expected: 67 },
  { note: 70, chord: [60, 64, 67], expected: 72 },
  { note: 55, chord: [62, 65, 69], expected: 53 },
  { note: 100, chord: [60, 64, 67], expected: 100 },
  { note: 50, chord: [60, 64, 67, 71], expected: 48 },
  { note: 40, chord: [60, 64, 67], expected: 40 },
  { note: 36, chord: [61, 65, 68], expected: 37 },
  { note: 90, chord: [62, 66, 69], expected: 90 },
  { note: 99, chord: [60, 64, 67], expected: 100 },
])('note $note moves to $expected in the chord', ({ note, chord, expected }) => {
  expect(nearestChordNote(note, chord)).toBe(expected);
});

test('a tune stays in the scale and within reach', () => {
  const scale = [0, 2, 4, 7, 9];
  for (let seed = 1; seed < 30; seed++) {
    const melody = new Melody({ density: 0.9, root: 60, scale }, 16, createRandom(seed * 7919));
    const notes = Array.from({ length: 512 }, (_, i) =>
      melody.noteAt(Math.floor(i / 16), i % 16, [60, 64, 67]),
    );
    const played = notes.filter((note) => note !== null);
    expect(played.length).toBeGreaterThan(100);
    expect(played.filter((note) => !scale.includes(note % 12))).toEqual([]);
    expect(Math.min(...played)).toBeGreaterThanOrEqual(55);
    expect(Math.max(...played)).toBeLessThanOrEqual(81);
  }
});
