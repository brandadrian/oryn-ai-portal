import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import content from '../../src/content/2027/muehlegg.json';
import { DistrictMap, type DistrictIndex } from '../../src/domain/city/district-map';
import { readTileFile, type CityTile } from '../../src/domain/city/tile';
import { LevelMap } from '../../src/domain/levels/level-map';
import { CameraLevel, PlayerLevel, type LevelWorld } from '../../src/domain/levels/player-level';
import { addWalkways, type Walkways } from '../../src/domain/levels/walkways';

const TILES = 'public/data/2027/tiles/';
const BODY_M = 0.27;
const STEP_M = 0.1;

type Place = readonly [x: number, z: number];

function readBuffer(name: string): ArrayBuffer {
  const file = readFileSync(TILES + name);
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
}

let districts: DistrictMap;

beforeAll(() => {
  const index = JSON.parse(readFileSync(`${TILES}index.json`, 'utf8')) as DistrictIndex;
  districts = new DistrictMap<CityTile>(index, new Int16Array(readBuffer('far.bin')));
  for (const key of ['1,3', '2,3', '1,4', '2,4', '1,5', '2,5']) {
    const place = districts.placeOf(key);
    const file = readBuffer(`t${place.i}_${place.j}.tile`);
    districts.tiles.set(
      key,
      readTileFile(place, file, districts, () => 6),
    );
  }
});

/** Somebody who goes straight from place to place and stops at the first wall */
function createWalker(start: Place) {
  const levels = new LevelMap();
  addWalkways(levels, content.walkways as unknown as Walkways);
  const world: LevelWorld = {
    levels,
    groundAt: (x, z) => districts.heightAt(x, z) ?? 6,
    isDriving: () => false,
  };
  const level = new PlayerLevel(world);
  let [x, z] = start;
  level.moveTo({ x, z });
  const isHit = (atX: number, atZ: number): boolean => level.isSolid(atX, atZ) ?? districts.isSolid(atX, atZ);
  const isBlocked = (atX: number, atZ: number): boolean =>
    isHit(atX, atZ) ||
    [-BODY_M, BODY_M].some((right) => [-BODY_M, BODY_M].some((front) => isHit(atX + right, atZ + front)));
  return {
    level,
    camera: new CameraLevel(level, world),
    /** True if nothing was in the way */
    goTo([toX, toZ]: Place): boolean {
      const steps = Math.ceil(Math.hypot(toX - x, toZ - z) / STEP_M);
      const [stepX, stepZ] = [(toX - x) / steps, (toZ - z) / steps];
      for (let i = 0; i < steps; i++) {
        if (isBlocked(x + stepX, z + stepZ)) return false;
        x += stepX;
        z += stepZ;
        level.moveTo({ x, z });
      }
      return true;
    },
  };
}

const { valley, top } = content.ride.stations;
const placeOf = (values: number[]): Place => [values[0] ?? 0, values[1] ?? 0];
/** In front of the door, in the door, in the hall at the stairs, at the car */
const VALLEY_WAY: Place[] = [[45.2, 258.5], [46.6, 260.5], [52.1, 268.15], placeOf(valley.exit)];
const TOP_WAY: Place[] = [[188.5, 556], placeOf(top.exit)];

describe('walking into the stations of the Mühleggbahn (FR-109 1)', () => {
  it('leads from the square through the hall up to the car', () => {
    const walker = createWalker([38, 254]);
    expect(VALLEY_WAY.map((place) => walker.goTo(place))).toEqual([true, true, true, true]);
    expect(walker.level.height).toBeCloseTo(10.16, 1);
  });

  it('keeps the camera below the roof', () => {
    const walker = createWalker([38, 254]);
    for (const place of VALLEY_WAY.slice(0, 3)) walker.goTo(place);
    expect(walker.camera.heightAt(51, 266.5, 20, 6.3)).toBeCloseTo(8.15, 1);
  });

  it('leads back down to the square', () => {
    const start = placeOf(valley.exit);
    const walker = createWalker(start);
    walker.level.arriveAt({ x: start[0], z: start[1] }, 11);
    const way = [...VALLEY_WAY.slice(0, -1).reverse(), [38, 254] as const];
    expect(way.map((place) => walker.goTo(place))).toEqual([true, true, true, true]);
    expect(walker.level.floor).toBeNull();
  });

  it('leads into the upper station and out again', () => {
    const walker = createWalker([189.2, 559]);
    expect(TOP_WAY.map((place) => walker.goTo(place))).toEqual([true, true]);
    expect(walker.level.height).toBeCloseTo(77.17, 2);
    expect(walker.goTo([188.5, 556])).toBe(true);
    expect(walker.goTo([189.2, 559])).toBe(true);
  });

  it('keeps the walls and the tracks closed', () => {
    expect(createWalker([46, 256]).goTo([49, 262])).toBe(false);
    expect(createWalker([191.5, 557]).goTo([190.5, 554])).toBe(false);
    const atCar = createWalker(placeOf(top.exit));
    expect(atCar.goTo([186.13, 551.55])).toBe(false);
  });

  it('lets the player board where the way ends', () => {
    for (const { board, exit, reach } of [valley, top])
      expect(Math.hypot((board[0] ?? 0) - (exit[0] ?? 0), (board[1] ?? 0) - (exit[1] ?? 0))).toBeLessThan(
        reach,
      );
  });
});
