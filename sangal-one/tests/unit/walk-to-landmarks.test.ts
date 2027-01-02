import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/landmarks.json' with { type: 'json' };
import { landmarks } from '../../src/content/schemas/landmarks';
import type { TileContent } from '../../src/domain/city/tile';
import { isOnStage } from '../../src/domain/city/water';
import { isInOutline } from '../../src/shared/geometry';
import { arenaObstacles } from '../../src/world/places/landmarks/arena';
import { terraceObstacles } from '../../src/world/places/landmarks/culture-museum/terrace-floor';
import { obstaclesPerTile, type Obstacles } from '../../src/world/places/landmarks/obstacles';
import { tileKeyAt } from '../../src/world/places/place-kit/place-surface';
import { heightInGrid } from '../../src/domain/city/height-grid';

const { cultureMuseum, arena } = landmarks.parse(content);
const TILE_M = 200;
const ORIGIN = { x: -345, z: -415 };
const POINTS = 41;
const HALF_BODY_M = 0.27;
const STEP_M = 0.1;
const LARGEST_STEP_M = 0.45;
const NEAR_WALL_M = 0.4;

type Spot = readonly [x: number, z: number];

/** The city as the player meets it: every question goes to the tile below the feet, as in the game */
class Walk {
  readonly #obstacles: Map<string, Obstacles>;
  readonly #tiles = new Map<string, ReturnType<typeof readTile>>();
  readonly #hidden: string;

  constructor(obstacles: Obstacles, hidden = '') {
    this.#obstacles = obstaclesPerTile(obstacles);
    this.#hidden = hidden;
  }

  #tileAt([x, z]: Spot) {
    const key = tileKeyAt(x, z);
    const tile = this.#tiles.get(key) ?? readTile(key, this.#hidden);
    this.#tiles.set(key, tile);
    return { ...tile, own: this.#obstacles.get(key) ?? { stages: [], solids: [] } };
  }

  heightAt([x, z]: Spot): number {
    const { own, grid } = this.#tileAt([x, z]);
    return own.stages.find((stage) => isOnStage(stage, x, z))?.height ?? heightInGrid(grid, x, z) / 100;
  }

  #isSolid([x, z]: Spot): boolean {
    const { own, outlines } = this.#tileAt([x, z]);
    if (own.stages.some((stage) => isOnStage(stage, x, z))) return false;
    return [...own.solids.map((solid) => solid[4]), ...outlines].some((one) => isInOutline(one, x, z));
  }

  #isFree([x, z]: Spot): boolean {
    const sides = [-HALF_BODY_M, 0, HALF_BODY_M];
    return sides.every((right) => sides.every((front) => !this.#isSolid([x + right, z + front])));
  }

  /** Goes straight ahead until something is in the way. Returns the last place and the largest step up or down. */
  go([fromX, fromZ]: Spot, [toX, toZ]: Spot): { end: Spot; height: number; largest: number } {
    const count = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / STEP_M);
    let end: Spot = [fromX, fromZ];
    let largest = 0;
    for (let i = 1; i <= count; i++) {
      const next: Spot = [fromX + ((toX - fromX) * i) / count, fromZ + ((toZ - fromZ) * i) / count];
      if (!this.#isFree(next)) break;
      largest = Math.max(largest, Math.abs(this.heightAt(next) - this.heightAt(end)));
      end = next;
    }
    return { end, height: this.heightAt(end), largest };
  }
}

function readTile(key: string, hidden: string) {
  const file = readFileSync(`public/data/2027/tiles/t${key.replace(',', '_')}.tile`);
  const textLength = file.readUInt32LE(0);
  const { houses, over } = JSON.parse(file.toString('utf8', 4, 4 + textLength)) as TileContent;
  const [column = 0, row = 0] = key.split(',').map(Number);
  const [x0, z0] = [ORIGIN.x + column * TILE_M, ORIGIN.z + row * TILE_M];
  const lines = [...houses.filter(({ id }) => id !== hidden).flatMap((house) => house.f), ...over];
  const outlines = lines.map((line) => line.map((value, i) => value / 100 + TILE_M / 2 + (i % 2 ? z0 : x0)));
  const heights = Array.from({ length: POINTS ** 2 }, (_, i) => file.readInt16LE(4 + textLength + i * 2));
  return { outlines, grid: { heights, columns: POINTS, rows: POINTS, step: 5, x0, z0 } };
}

describe('way from the pavement to the columns of the Kulturmuseum', () => {
  const walk = new Walk(terraceObstacles(cultureMuseum));
  const [[fromX, fromZ], [toX, toZ]] = [cultureMuseum.frontFrom, cultureMuseum.frontTo];
  const length = Math.hypot(toX - fromX, toZ - fromZ);
  const [ux, uz] = [(toX - fromX) / length, (toZ - fromZ) / length];
  const before = (along: number, out: number): Spot => [
    (fromX + toX) / 2 + ux * along - uz * out,
    (fromZ + toZ) / 2 + uz * along + ux * out,
  ];

  it.each([-5, -3, -1, 0, 1, 3, 5])('leads up the stairs %i m beside the middle', (along) => {
    const { end, height, largest } = walk.go(before(along, 22), before(along, -5));
    expect(height).toBeCloseTo(cultureMuseum.heights.floor);
    expect(largest).toBeLessThan(LARGEST_STEP_M);
    const [x, z] = before(along, 1.5);
    expect(Math.hypot(end[0] - x, end[1] - z)).toBeLessThan(NEAR_WALL_M + HALF_BODY_M);
  });

  it.each([-9, 9])('ends on the terrace before the plinth %i m beside the middle', (along) => {
    expect(walk.go(before(along, 22), before(along, -5)).height).toBeCloseTo(cultureMuseum.heights.terrace);
  });

  it.each([-16, 16])('is closed by the wall of the terrace %i m beside the middle', (along) => {
    expect(walk.go(before(along, 22), before(along, -5)).height).toBeLessThan(-9);
  });
});

describe('way into the arena of the Olma', () => {
  const walk = new Walk(arenaObstacles(arena), arena.house);

  it('leads from the forecourt over the sand up to the rim', () => {
    const sand = walk.go([489, -786], [509.6, -768]);
    expect(sand.end).toEqual([509.6, -768]);
    expect(sand.height).toBeCloseTo(arena.sandY, 0);
    const up = walk.go(sand.end, [560, -740]);
    expect(up.height).toBeCloseTo(arena.rimY);
    expect(up.largest).toBeLessThan(LARGEST_STEP_M);
  });
});
