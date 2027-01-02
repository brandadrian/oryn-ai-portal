import type { Texture } from 'three';
import type { GroundKind, StationContent } from '../../../content/schemas/station';
import type { HouseUse } from '../../../domain/city/tile';
import type { StationTile } from './station-site';
import type { Spot, TrackGrid } from './track-grid';

/** What the ground of the station needs from the city */
export interface GroundOfCity {
  paintGround: (tile: StationTile, size: number) => Texture;
  plantTile: (tile: StationTile) => void;
  /** Style that a house was modelled on */
  looksLikeOf: (houseId: string) => HouseUse | undefined;
}

const PICTURE_PX = 256;
const JOINT_M = 0.07;

type Field = [kind: GroundKind, outline: Spot[]];

const stripOf = (
  grid: TrackGrid,
  [from, to, near, far]: readonly [number, number, number, number],
): Spot[] => [grid.spot(from, near), grid.spot(to, near), grid.spot(to, far), grid.spot(from, far)];

/** Places where a line of the grid crosses the outline, sorted */
function cuts(points: Spot[], axis: 0 | 1, value: number): number[] {
  const other = axis === 0 ? 1 : 0;
  const result: number[] = [];
  points.forEach((first, i) => {
    const second = points[(i + 1) % points.length] ?? first;
    if (first[axis] > value !== second[axis] > value)
      result.push(
        first[other] +
          ((second[other] - first[other]) * (value - first[axis])) / (second[axis] - first[axis]),
      );
  });
  return result.sort((a1, b1) => a1 - b1);
}

/** Joints of the slabs on the square: narrow strips, cut at the outline */
function joints(grid: TrackGrid, plaza: StationContent['plaza']): Field[] {
  const points: Spot[] = plaza.map(([x, z]) => grid.trackSpot(x, z));
  const fields: Field[] = [];
  for (let across = -80; across < 0; across += 1.1) {
    const cut = cuts(points, 1, across);
    for (let i = 0; i + 1 < cut.length; i += 2)
      fields.push(['joint', stripOf(grid, [cut[i] ?? 0, cut[i + 1] ?? 0, across, across + JOINT_M])]);
  }
  for (let along = -60; along < 80; along += 2.2) {
    const cut = cuts(points, 0, along);
    for (let i = 0; i + 1 < cut.length; i += 2)
      fields.push(['joint', stripOf(grid, [along, along + JOINT_M, cut[i] ?? 0, cut[i + 1] ?? 0])]);
  }
  return fields;
}

/** All painted fields of the station, in the order they are painted */
export const groundFields = (grid: TrackGrid, place: StationContent): Field[] => [
  ...place.groundPaint.map((field): Field => [
    field.kind,
    'strip' in field ? stripOf(grid, field.strip) : field.outline.map(([x, z]): Spot => [x, z]),
  ]),
  ...joints(grid, place.plaza),
];

/** Strips along the tracks where no tree stands: from, to, near side, far side */
const NO_TREES: [number, number, number, number][] = [
  [-210, 125, 16, 83],
  [-125, 36, -12.5, 30],
  [-30, 62, -29.5, -17],
  [-23, 56, -42, -34],
  [-200, -125, -16, 0],
];

/** Trees that would stand in the tracks or under the roofs */
function isTreeInTheWay(grid: TrackGrid, x: number, z: number): boolean {
  const [along, across] = grid.trackSpot(x, z);
  return (
    grid.isInOpening(x, z, 1) ||
    NO_TREES.some(([from, to, near, far]) => along > from && along < to && across > near && across < far)
  );
}

function clearTrees(tile: StationTile, grid: TrackGrid, city: GroundOfCity): void {
  const keep = tile.trees.map(([x, z]) => !isTreeInTheWay(grid, tile.cx + x / 100, tile.cz + z / 100));
  if (!keep.includes(false) || !tile.leaves) return;
  for (const leaves of Object.values(tile.leaves)) {
    leaves.removeFromParent();
    leaves.dispose();
  }
  tile.leaves = null;
  tile.trees = tile.trees.filter((_, i) => keep[i]);
  tile.trunks = tile.trunks.filter((_, i) => keep[i]);
  city.plantTile(tile);
}

/** Paints the ground of a tile, removes trees in the way and hands on the styles of the houses */
export function prepareGround(tile: StationTile, grid: TrackGrid, fields: Field[], city: GroundOfCity): void {
  tile.areas.push(
    ...fields.map(([kind, outline]): [string, number[][]] => [
      kind,
      [outline.flatMap(([x, z]) => [(x - tile.cx) * 100, (z - tile.cz) * 100])],
    ]),
  );
  tile.coarse.dispose();
  tile.groundMat.map = tile.coarse = city.paintGround(tile, PICTURE_PX);
  clearTrees(tile, grid, city);
  for (const house of tile.houses) {
    const style = city.looksLikeOf(house.id);
    if (style) house.s = style;
  }
}
