import { describe, expect, it } from 'vitest';
import type { CityTile } from '../../src/domain/city/tile';
import { digWater, findShore, isInWater, isOnStage, WaterLevels } from '../../src/domain/city/water';
import { LineFrame } from '../../src/shared/geometry';

const GRID = { tile: 20, step: 5, pointsPerSide: 5 };
/** A pond of 10 x 10 m with an island of 2 x 2 m in the middle of a level tile */
const POND = [-500, -500, 500, -500, 500, 500, -500, 500];
const ISLAND = [-100, -100, 100, -100, 100, 100, -100, 100];

const createTile = (x0: number, height: number, rings: number[][] = [ISLAND, POND]): CityTile =>
  ({
    x0,
    z0: 0,
    cx: x0 + 10,
    cz: 10,
    ground: new Int16Array(25).fill(height * 100),
    areas: [['water', rings]],
  }) as unknown as CityTile;

describe('water', () => {
  it('is the largest outline, the others are islands', () => {
    const [pond] = new WaterLevels().findIn(createTile(0, 3), GRID);
    if (!pond) throw new Error('no pond');
    expect(pond.level).toBeCloseTo(3);
    expect(isInWater(pond, 7, 7)).toBe(true);
    expect(isInWater(pond, 10, 10)).toBe(false);
  });

  it('has the same level in neighbouring tiles', () => {
    const levels = new WaterLevels();
    levels.findIn(createTile(0, 3, [[-500, -500, 1000, -500, 1000, 500, -500, 500]]), GRID);
    const [other] = levels.findIn(createTile(20, 7, [[-1000, -500, 500, -500, 500, 500, -1000, 500]]), GRID);
    expect(other?.level).toBeCloseTo(3);
  });

  it('lies in a hollow with a shore around it', () => {
    const tile = createTile(0, 3);
    const [pond] = new WaterLevels().findIn(tile, GRID);
    if (!pond) throw new Error('no pond');
    tile.ground[0] = 100;
    tile.ground[1] = 100;
    digWater(tile, GRID, { ...pond, holes: [] });
    expect(tile.ground[12]).toBe(220);
    // 5 m away from the pond it is raised, the corner of the tile lies too far away
    expect(tile.ground[1]).toBe(285);
    expect(tile.ground[0]).toBe(100);
  });

  it('tells the way from the shore into the water', () => {
    const areas = new WaterLevels().findIn(createTile(0, 3, [POND]), GRID);
    const shore = findShore(areas, 10, 2, 40);
    expect(shore).toMatchObject({ x: 10, z: 5, distance: 3 });
    expect(shore?.nz).toBeCloseTo(1);
    expect(findShore(areas, 10, 2, 2)).toBeNull();
  });

  it('can be crossed on a turned landing stage', () => {
    const stage = {
      frame: new LineFrame({ x: 10, z: 10 }, 0, 1),
      halfLength: 4,
      halfWidth: 1,
      height: 3.2,
    };
    expect(isOnStage(stage, 10.5, 13.5)).toBe(true);
    expect(isOnStage(stage, 13.5, 10.5)).toBe(false);
  });
});
