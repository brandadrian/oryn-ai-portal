import { describe, expect, it } from 'vitest';
import { streetCorners, streetPlates } from '../../src/domain/city/street-plates';
import type { TileRoad, TileWall } from '../../src/domain/city/tile';

// Two streets cross in the middle of the tile, lines in centimetres
const ostweg: TileRoad = ['Ostweg', 'residential', 0, 0, [-5000, 0, 0, 0, 5000, 0]];
const roads: TileRoad[] = [ostweg, ['Nordgasse', 'residential', 0, 0, [0, -5000, 0, 0, 0, 5000]]];
// A house wall north of the eastern arm, facing it
const wall: TileWall = [300, -500, 1500, -500, 0, 800, 900, 1];
const width = (): number => 1.4;

describe('names at the corners', () => {
  it('finds both streets of a junction, a few steps into each', () => {
    const corners = streetCorners(roads);
    expect(corners.map(({ name }) => name).sort()).toEqual(['Nordgasse', 'Ostweg']);
    for (const { at } of corners) expect(Math.hypot(...at)).toBeCloseTo(7);
  });

  it('names no corner where only one street runs, and none of a motorway', () => {
    expect(streetCorners([ostweg])).toEqual([]);
    const motorway: TileRoad = ['A1', 'motorway', 0, 1, [0, -5000, 0, 0, 0, 5000]];
    expect(streetCorners([ostweg, motorway])).toEqual([]);
  });

  it('hangs the plate on the wall towards the street, just in front of it', () => {
    const east = streetPlates(roads, [wall], width).find(({ name }) => name === 'Ostweg');
    expect(east?.onPost).toBe(false);
    expect(east?.at[0]).toBeCloseTo(7);
    expect(east?.at[1]).toBeCloseTo(-4.92);
    // Read from the south, right is to the east
    expect(east?.right[0]).toBeCloseTo(1);
  });

  it('stands on a post beside the street where no wall is near', () => {
    for (const { at, onPost } of streetPlates(roads, [], width)) {
      expect(onPost).toBe(true);
      expect(Math.min(Math.abs(at[0]), Math.abs(at[1]))).toBeGreaterThan(2.7);
    }
  });
});
