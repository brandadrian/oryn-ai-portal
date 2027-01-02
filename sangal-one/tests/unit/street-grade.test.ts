import { describe, expect, it } from 'vitest';
import { gradeTile, type StreetGrade } from '../../src/domain/city/street-grade';
import type { CityTile } from '../../src/domain/city/tile';
import content from '../../src/content/2027/oberstrasse.json' with { type: 'json' };

const grid = { tile: 20, step: 5, pointsPerSide: 5 };
const slope = (): CityTile =>
  ({ x0: 0, z0: 0, ground: Int16Array.from({ length: 25 }, (_, i) => Math.floor(i / 5) * 200) }) as CityTile;
const grade: StreetGrade = {
  flat: 5,
  blend: 5,
  lines: [
    [
      [0, 0, 1],
      [20, 0, 1],
    ],
  ],
};

describe('level ground across a street', () => {
  it('is level near the street and measured further away', () => {
    const tile = slope();
    gradeTile(tile, grid, grade);
    expect(tile.ground[0]).toBe(100);
    expect(tile.ground[5]).toBe(100);
    expect(tile.ground[10]).toBe(400);
    expect(tile.ground[20]).toBe(800);
  });

  it('gives the sample of the Oberstrasse a line with heights', () => {
    expect(content.grade.lines.every((line) => line.length > 2)).toBe(true);
  });
});
