// Small things on the streets: those of the old town at the start, those of a district together with its lamps.
// The entries are in content/<year>/street-things.json, drawing: world/city/furniture/street-things.ts
import type { Group, Object3D } from 'three';
import type { StreetThing } from '../../../content/schemas/street-things';
import { faceRoads, thingsByTile, type Segment } from '../../../domain/city/street-things';
import type { CityTile } from '../../../domain/city/tile';
import type { District } from '../../../domain/traffic/district-ground';
import type { PlaceTools } from '../../../world/building-kit/place-tools';
import { drawStreetThings, RADIUS } from '../../../world/city/furniture/street-things';
import { content, data } from '../core/loaded-data';
import { parts } from '../parts';

let byTile: Map<string, StreetThing[]> | undefined;

/** A loaded tile with the roads as the traffic reads them */
type Tile = CityTile & Pick<District, 'roads'>;

const colorOf = (line: string): string =>
  content.buses.lines.find(({ ref }) => ref === line)?.colour ?? '#c9ced4';

export function drawOldTownThings(
  scene: Object3D,
  tools: Pick<PlaceTools, 'groundAt' | 'addObstacle'>,
): void {
  const things = content.streetThings.things.filter(
    ({ at }) => parts.districts.inCore(...at) && !parts.terrain.footprint(...at),
  );
  const roads = data.flatMap(([, points]) =>
    points.slice(1).map(([toX, toZ], i): Segment => [points[i]?.[0] ?? 0, points[i]?.[1] ?? 0, toX, toZ]),
  );
  scene.add(drawStreetThings(faceRoads(things, roads), tools, colorOf));
}

const roadsOf = ({ cx, cz, roads }: Tile): Segment[] =>
  roads.flatMap((road) => {
    const path = road[4];
    const segments: Segment[] = [];
    for (let i = 2; i < path.length; i += 2)
      segments.push([
        cx + (path[i - 2] ?? 0) / 100,
        cz + (path[i - 1] ?? 0) / 100,
        cx + (path[i] ?? 0) / 100,
        cz + (path[i + 1] ?? 0) / 100,
      ]);
    return segments;
  });

/** Adds the things of a district tile to `group`, which is shown and hidden with the lamps of the tile */
export function addTileThings(tile: Tile, group: Group): void {
  byTile ??= thingsByTile(content.streetThings.things, (x, z) => parts.districts.tileKey(x, z));
  const { districts } = parts.districts;
  const things = (byTile.get(districts.keyAt(tile.cx, tile.cz)) ?? []).filter(
    ({ at }) => !parts.districts.inCore(...at) && !districts.isSolid(...at),
  );
  if (!things.length) return;
  for (const { kind, at } of things) tile.trunks.push([at[0], at[1], RADIUS[kind]]);
  const tools = {
    groundAt: (x: number, z: number) => parts.districts.tileHeight(tile, x, z),
    addObstacle: () => undefined,
  };
  group.add(drawStreetThings(faceRoads(things, roadsOf(tile)), tools, colorOf, Infinity));
}
