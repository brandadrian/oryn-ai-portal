// Streets, tracks and areas around a rental scooter, read from the old town and the tiles of the districts
import { isInOutline } from '../../shared/geometry';
import type { CityTile } from '../city/tile';
import type { VisitWays } from './scooter-ground';
import type { Coordinate } from './segment';

type Visit = Parameters<VisitWays>[3];

/** Where the ways come from */
export interface WaySources {
  /** Tram tracks of the old town: [x, z, x, z, …] in metres */
  tramTracks: readonly (readonly number[])[];
  /** Roads of the old town as in old-town.json: [id, points, is building, kind] */
  oldTownWays: readonly (readonly [unknown, readonly Coordinate[], unknown, string, ...unknown[]])[];
  /** Other kinds of old town ways are left out */
  isKnownKind: (kind: string) => boolean;
  /** The loaded tiles around a place */
  tilesAround: (x: number, z: number, radius: number) => Iterable<CityTile>;
}

/** Calls visit for each piece of a list x, z, x, z in the given unit, moved by (x0, z0) */
function visitLine(
  points: readonly number[],
  place: { x0: number; z0: number; unit: number },
  visit: (x1: number, z1: number, x2: number, z2: number) => void,
): void {
  const xAt = (i: number) => place.x0 + (points[i] ?? 0) / place.unit;
  const zAt = (i: number) => place.z0 + (points[i] ?? 0) / place.unit;
  for (let i = 2; i < points.length; i += 2) visit(xAt(i - 2), zAt(i - 1), xAt(i), zAt(i + 1));
}

function visitTile(tile: CityTile, visit: Visit): void {
  const place = { x0: tile.cx, z0: tile.cz, unit: 100 };
  const visitAs = (points: readonly number[], kind: string) => {
    visitLine(points, place, (x1, z1, x2, z2) => {
      visit(x1, z1, x2, z2, kind);
    });
  };
  for (const [, kind, , , points] of tile.roads) visitAs(points, kind.replace('_link', ''));
  for (const [, points] of tile.rails) visitAs(points, 'rail');
}

export function createVisitWays({
  tramTracks,
  oldTownWays,
  isKnownKind,
  tilesAround,
}: WaySources): VisitWays {
  return (centreX, centreZ, radius, visit) => {
    for (const track of tramTracks)
      visitLine(track, { x0: 0, z0: 0, unit: 1 }, (x1, z1, x2, z2) => {
        visit(x1, z1, x2, z2, 'tram');
      });
    for (const [, points, isBuilding, kind] of oldTownWays) {
      if (isBuilding || !isKnownKind(kind)) continue;
      points.forEach((point, i) => {
        const before = points[i - 1];
        if (before) visit(...before, ...point, kind);
      });
    }
    for (const tile of tilesAround(centreX, centreZ, radius)) visitTile(tile, visit);
  };
}

/** Kind of the topmost area at a place, such as 'grass' or 'paved'; '' if none */
export function surfaceIn(tile: Pick<CityTile, 'cx' | 'cz' | 'areas'>, x: number, z: number): string {
  const tileX = (x - tile.cx) * 100;
  const tileZ = (z - tile.cz) * 100;
  const isInside = ([, rings]: CityTile['areas'][number]) =>
    rings.filter((ring) => isInOutline(ring, tileX, tileZ)).length % 2 === 1;
  return tile.areas.findLast(isInside)?.[0] ?? '';
}
