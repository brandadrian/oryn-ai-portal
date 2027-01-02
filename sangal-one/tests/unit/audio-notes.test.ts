import { describe, expect, test } from 'vitest';
import { bassNote, fifthOf, hertzOf, readScore, thirdBelow } from '../../src/domain/audio/notes';

test.each([
  { note: 69, hertz: 440 },
  { note: 81, hertz: 880 },
  { note: 60, hertz: 261.626 },
])('note $note has $hertz hertz', ({ note, hertz }) => {
  expect(hertzOf(note)).toBeCloseTo(hertz, 2);
});

describe('readScore', () => {
  test.each([
    { score: 'a4', expected: [{ at: 0, note: 69, steps: 1 }] },
    {
      score: 'c5/2 eb5 f#5/3',
      expected: [
        { at: 0, note: 72, steps: 2 },
        { at: 2, note: 75, steps: 1 },
        { at: 3, note: 78, steps: 3 },
      ],
    },
    { score: 'r/4 bb4/2', expected: [{ at: 4, note: 70, steps: 2 }] },
    { score: 'c4', expected: [{ at: 0, note: 60, steps: 1 }] },
    { score: 'd#4/2', expected: [{ at: 0, note: 63, steps: 2 }] },
    { score: 'eb3', expected: [{ at: 0, note: 51, steps: 1 }] },
    { score: 'r', expected: [] },
    { score: 'r/2 c4', expected: [{ at: 2, note: 60, steps: 1 }] },
    {
      score: 'f#3/3 g3',
      expected: [
        { at: 0, note: 54, steps: 3 },
        { at: 3, note: 55, steps: 1 },
      ],
    },
    { score: 'a0', expected: [{ at: 0, note: 21, steps: 1 }] },
    { score: 'c9', expected: [{ at: 0, note: 120, steps: 1 }] },
    { score: 'bb5/4', expected: [{ at: 0, note: 82, steps: 4 }] },
    { score: 'b#4', expected: [{ at: 0, note: 72, steps: 1 }] },
    { score: 'cb4', expected: [{ at: 0, note: 59, steps: 1 }] },
    {
      score: 'g#2/2 a2/2 b2',
      expected: [
        { at: 0, note: 44, steps: 2 },
        { at: 2, note: 45, steps: 2 },
        { at: 4, note: 47, steps: 1 },
      ],
    },
  ])('$score', ({ score, expected }) => {
    expect(readScore(score)).toEqual(expected);
  });
});

test.each([
  { root: 2, bass: 38, fifth: 45 },
  { root: 9, bass: 45, fifth: 40 },
  { root: 0, bass: 48, fifth: 43 },
  { root: 1, bass: 49, fifth: 44 },
  { root: 3, bass: 39, fifth: 46 },
  { root: 4, bass: 40, fifth: 47 },
  { root: 5, bass: 41, fifth: 48 },
  { root: 6, bass: 42, fifth: 49 },
  { root: 7, bass: 43, fifth: 50 },
  { root: 8, bass: 44, fifth: 39 },
])('the bass of root $root alternates between $bass and $fifth', ({ root, bass, fifth }) => {
  expect(bassNote(root)).toBe(bass);
  expect(fifthOf(bass)).toBe(fifth);
});

const C_MAJOR = [0, 2, 4, 5, 7, 9, 11];

test.each([
  { note: 72, third: -3 },
  { note: 76, third: -4 },
  { note: 73, third: -4 },
  { note: 74, third: -3 },
  { note: 75, third: -3 },
  { note: 77, third: -3 },
  { note: 78, third: -4 },
  { note: 79, third: -3 },
  { note: 80, third: -3 },
  { note: 81, third: -4 },
  { note: 82, third: -3 },
  { note: 83, third: -4 },
  { note: 60, third: -3 },
  { note: 61, third: -4 },
])('the second voice of note $note in C major is $third away', ({ note, third }) => {
  expect(thirdBelow(note, C_MAJOR)).toBe(third);
});
