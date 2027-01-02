// The streets, tracks and ways of the whole city of 2027 for the tests, read from the files of the game
import { readdirSync, readFileSync } from 'node:fs';
import buses from '../../src/content/2027/buses.json';
import blumenbergplatz from '../../src/content/2027/blumenbergplatz.json';
import rail from '../../src/content/2027/rail.json';
import traffic from '../../src/content/2027/road-traffic.json';
import { KINDS_WITH_SIDEWALK, ROAD_LOOKS, roadKindOf, UNKNOWN_ROAD } from '../../src/domain/city/road-kinds';
import { createPaintedStreet } from '../../src/domain/people/painted-street';
import { carriageways, trackways, type Carriageway } from '../../src/domain/people/street-rule';
import type { District } from '../../src/domain/traffic/district-ground';
import type { Way } from '../../src/domain/traffic/old-town-net';
import type { RoadLine } from '../../src/domain/traffic/passers-by';
import { createRoadLines } from '../../src/domain/traffic/road-lines';

const TILES = 'public/data/2027/tiles/';
const { limits, fastRoads } = traffic.districts;
const isCarRoad = (kind: string): boolean => kind in limits || fastRoads.includes(kind);
export const hasSidewalk = (kind: string): boolean => KINDS_WITH_SIDEWALK.has(kind);

/** Old town and the lines of buses and trains, wherever they run */
export function innerStreets(): Carriageway[] {
  const { buildings_roads: ways } = JSON.parse(readFileSync('public/data/2027/old-town.json', 'utf8')) as {
    buildings_roads: Way[];
  };
  return [
    ...carriageways(ways, traffic.oldTown as Parameters<typeof carriageways>[1], buses.lines),
    ...trackways(rail.lines as unknown as Parameters<typeof trackways>[0]),
  ];
}

/** Every tile around the old town with its roads */
export function readTiles(): District[] {
  const index = JSON.parse(readFileSync(`${TILES}index.json`, 'utf8')) as {
    origin: [number, number];
    tile: number;
  };
  return readdirSync(TILES).flatMap((name) => {
    const [, i, j] = /^t(-?\d+)_(-?\d+)\.tile$/.exec(name) ?? [];
    if (i === undefined || j === undefined) return [];
    const file = readFileSync(TILES + name);
    const { roads } = JSON.parse(file.toString('utf8', 4, 4 + file.readUInt32LE(0))) as Pick<
      District,
      'roads'
    >;
    const middle = (number: number, start: number) => start + (number + 0.5) * index.tile;
    const [cx, cz] = [middle(+i, index.origin[0]), middle(+j, index.origin[1])];
    return [{ key: `${i},${j}`, i: +i, j: +j, cx, cz, roads, solids: [], trunks: [] }];
  });
}

export const roadLines: (tile: District) => RoadLine[] = createRoadLines(
  (kind) => (ROAD_LOOKS[roadKindOf(kind)] ?? UNKNOWN_ROAD)[0],
);

/** The roads with cars around the old town */
export const outerStreets = (tiles: readonly District[]): Carriageway[] =>
  tiles
    .flatMap(roadLines)
    .flatMap(([x1, z1, x2, z2, half, kind]) =>
      isCarRoad(kind) ? [{ from: [x1, z1] as const, to: [x2, z2] as const, half }] : [],
    );

/** The road of the Blumenbergplatz up to its kerbs */
export const isPainted = createPaintedStreet(
  blumenbergplatz as unknown as Parameters<typeof createPaintedStreet>[0],
);
