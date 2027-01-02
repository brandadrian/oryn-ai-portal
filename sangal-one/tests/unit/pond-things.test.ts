import { describe, expect, it } from 'vitest';
import southJson from '../../src/content/2027/south.json';
import { south } from '../../src/content/schemas/south';

/** Tiles are 200 m wide, the city begins at this corner */
const tileKeyOf = ([x, z]: readonly [number, number]): string =>
  `${Math.floor((x + 345) / 200)},${Math.floor((z + 415) / 200)}`;

describe('things at the ponds', () => {
  const { ponds, bathing } = south.parse(southJson);

  it('stand on tiles that are drawn as ponds', () => {
    const starts = [
      ...ponds.boards.map(({ at }) => at),
      ...ponds.walls.map(({ from }) => from),
      ...ponds.decks.map(({ at }) => at),
      ...ponds.floats.flatMap(([start]) => (start ? [start] : [])),
      ...ponds.slides.map(({ at }) => at),
      ...ponds.playgrounds.map(({ at }) => at),
    ];
    expect(starts.length).toBeGreaterThan(10);
    for (const start of starts) expect(Object.keys(bathing.spots)).toContain(tileKeyOf(start));
  });

  it('has the boards of 1 m and 3 m', () => {
    expect(ponds.boards.map(({ height }) => height).sort()).toEqual([1, 3, 3]);
  });
});
