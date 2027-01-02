/**
 * Johann Sebastian Bach (1685-1750), Prelude in C major BWV 846, the first bars: public domain.
 * Each bar is a broken chord of five notes, written as MIDI numbers from low to high.
 */
export const PRELUDE_BARS: readonly (readonly [number, number, number, number, number])[] = [
  [60, 64, 67, 72, 76],
  [60, 62, 69, 74, 77],
  [59, 62, 67, 74, 77],
  [60, 64, 67, 72, 76],
  [60, 64, 69, 76, 81],
  [60, 62, 66, 69, 74],
  [59, 62, 67, 74, 79],
  [59, 60, 64, 67, 72],
  [57, 60, 64, 67, 72],
  [50, 57, 62, 66, 72],
  [55, 59, 62, 67, 71],
];

/** Order of the five notes in half a bar */
export const PRELUDE_FIGURE = [0, 1, 2, 3, 4, 2, 3, 4] as const;

export const hertzOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
