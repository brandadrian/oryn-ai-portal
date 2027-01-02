import { describe, expect, it } from 'vitest';
import { drapeTriangles } from '../../src/domain/city/drape';
import { isInHouse } from '../../src/domain/city/footprints';
import { heightInGrid } from '../../src/domain/city/height-grid';
import {
  clipToOldTown,
  distanceToOldTown,
  isInOldTown,
  nearestInOldTown,
} from '../../src/domain/city/old-town-area';
import {
  findCorners,
  findFronts,
  type MeasuredHouse,
  type MeasuredWall,
} from '../../src/domain/city/old-town-walls';
import { boundsOf, distanceToRing, isInRing, signedAreaOf, type Ring } from '../../src/domain/city/ring';

describe('ground', () => {
  const grid = { heights: [0, 2, 4, 6], columns: 2, rows: 2, step: 10, x0: 100, z0: 200 };

  it('is measured between the heights of a grid', () => {
    expect(heightInGrid(grid, 105, 200)).toBeCloseTo(1);
    expect(heightInGrid(grid, 105, 205)).toBeCloseTo(3);
    expect(heightInGrid(grid, 0, 0)).toBeCloseTo(0);
  });

  it('carries triangles, large ones in several pieces', () => {
    const triangle = [0, 1, 0, 8, 1, 0, 0, 1, 8];
    const [whole] = drapeTriangles(triangle, [0, 0, 1, 0, 1, 1], false, (x) => x);
    expect(whole).toEqual([0, 1, 0, 8, 9, 0, 0, 1, 8]);
    const [divided, uvs] = drapeTriangles(triangle, [0, 0, 1, 0, 1, 1], true, (x) => x);
    expect(divided.length).toBeGreaterThan(whole.length);
    expect(uvs.length / 2).toBe(divided.length / 3);
  });

  it('knows where houses stand', () => {
    const footprints = { grid: [0, 1, 0, 0], w: 2, h: 2, x0: 10, z0: 20 };
    expect(isInHouse(footprints, 10.3, 20.1)).toBe(true);
    expect(isInHouse(footprints, 10.1, 20.1)).toBe(false);
    expect(isInHouse(footprints, 9.9, 20.1)).toBe(false);
  });
});

describe('edge of the old town', () => {
  it('is found from both sides', () => {
    expect(isInOldTown(225, 254)).toBe(true);
    expect(isInOldTown(226, 0)).toBe(false);
    expect(nearestInOldTown(300, 0)).toEqual([225, 0]);
    expect(distanceToOldTown(228, 258)).toBeCloseTo(5);
  });

  it('cuts lines and areas', () => {
    expect(
      clipToOldTown([
        [200, 0],
        [250, 0],
      ]),
    ).toEqual([
      [200, 0],
      [225, 0],
    ]);
    const area = clipToOldTown(
      [
        [200, 0],
        [250, 0],
        [250, 10],
        [200, 10],
      ],
      true,
    );
    expect(Math.abs(signedAreaOf(area))).toBeCloseTo(250);
  });
});

describe('ring', () => {
  const square: Ring = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];

  it('has an area, bounds and an inside', () => {
    expect(signedAreaOf(square)).toBe(100);
    expect(boundsOf(square, 1)).toEqual({ minX: -1, maxX: 11, minZ: -1, maxZ: 11 });
    expect(isInRing(square, 5, 5)).toBe(true);
    expect(isInRing(square, 15, 5)).toBe(false);
    expect(distanceToRing(square, 5, 8)).toBeCloseTo(2);
    expect(distanceToRing(square, 13, 14)).toBeCloseTo(5);
  });
});

describe('measured walls', () => {
  const wall = (x1: number, z1: number, x2: number, z2: number, isAtStreet = 1): MeasuredWall =>
    [x1, z1, x2, z2, 0, 9, 12, isAtStreet, 0, '', undefined] as unknown as MeasuredWall;
  const long = wall(0, 0, 12, 0);
  const short = wall(12, 0, 12, 8);
  const hidden = wall(0, 8, 20, 8, 0);
  const houseOf = (walls: MeasuredWall[]): MeasuredHouse =>
    ['7', 0, 6, 4, 0, 0, walls] as unknown as MeasuredHouse;

  it('choose the longest one at a street as the front', () => {
    expect(findFronts([houseOf([short, long, hidden])], {}, []).get('7')).toBe(long);
  });

  it('follow the description of the house, and the shopping street', () => {
    const houses = [houseOf([short, long])];
    expect(findFronts(houses, { '7': { face: [12, 4] } }, []).get('7')).toBe(short);
    expect(findFronts(houses, { '7': {} }, [[22, 0, 22, 8]]).get('7')).toBe(short);
  });

  it('give a round corner evenly spread windows', () => {
    const pieces = [wall(0, 0, 1, 0), wall(1, 0, 2, 0.2), wall(2, 0.2, 3, 0.6), wall(3, 0.6, 4, 1.2)];
    const corners = findCorners([houseOf([long, ...pieces])]);
    expect(corners.has(long)).toBe(false);
    expect(pieces.map((piece) => corners.get(piece)?.hasWindow).filter(Boolean)).toHaveLength(3);
  });
});
