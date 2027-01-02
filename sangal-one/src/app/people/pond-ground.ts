// Where at a pond people can swim and where a towel can lie, from the tiles around it (FR-111 point 11)
import { lawnsOf, pathTest } from '../../domain/city/lawns';
import { isInRing } from '../../domain/city/ring';
import { findShore, isInWater, type WaterArea } from '../../domain/city/water';
import type { Place } from './place-crowds';
import type { PondGround } from '../../domain/people/pond-crowd';
import type { TileView } from '../../world/city/district/tile-view';

/** Swimmers keep away from the shore and from rafts */
const SHORE_M = 1.6;
const RAFT_M = 4.5;
/** Towels lie this far from the water */
const LAWN_FROM_M = 2.5;
const LAWN_TO_M = 24;
/** Somebody who lies does not reach over an edge: the ground differs less than this over the body */
const HALF_BODY_M = 0.9;
const LEVEL_M = 0.24;

export interface PondWorld {
  tileAt: (x: number, z: number) => TileView | undefined;
  isOnDeck: (x: number, z: number) => boolean;
  isFree: (x: number, z: number) => boolean;
  groundAt: (x: number, z: number) => number;
}

const AROUND = [-1, 0, 1];

export function pondGround(
  { x, z, radius }: Place,
  { tileAt, isOnDeck, isFree, groundAt }: PondWorld,
): (PondGround & { level: number }) | null {
  const near = AROUND.flatMap((i) => AROUND.map((j) => tileAt(x + i * radius, z + j * radius)));
  const tiles = [...new Set(near.filter((tile) => tile !== undefined))];
  const waters = tiles.flatMap((tile): WaterArea[] => tile.water ?? []);
  const shore = findShore(waters, x, z, radius);
  if (!shore) return null;
  // Only the pond itself and not the next one on its other level
  const pond = waters.filter(({ level }) => level === shore.level);
  const lawns = tiles.flatMap(lawnsOf);
  const rafts = tiles.flatMap((tile) => tile.rafts ?? []);
  const isWet = (atX: number, atZ: number) => pond.some((area) => isInWater(area, atX, atZ));
  // A pond is cut where two tiles meet, so the shore is where the water around ends
  const isInside = (atX: number, atZ: number) =>
    AROUND.every((i) => AROUND.every((j) => isWet(atX + i * SHORE_M, atZ + j * SHORE_M)));
  const isOnPath = pathTest(tiles, { x, z }, radius + LAWN_TO_M);
  const isLevel = (atX: number, atZ: number) => {
    const heights = AROUND.flatMap((i) =>
      AROUND.map((j) => groundAt(atX + i * HALF_BODY_M, atZ + j * HALF_BODY_M)),
    );
    return Math.max(...heights) - Math.min(...heights) < LEVEL_M;
  };
  return {
    level: shore.level,
    isOpen: (atX, atZ) =>
      isInside(atX, atZ) &&
      !isOnDeck(atX, atZ) &&
      rafts.every(([raftX, raftZ]) => Math.hypot(raftX - atX, raftZ - atZ) > RAFT_M),
    lawnTo: (atX, atZ) => {
      const edge = findShore(pond, atX, atZ, LAWN_TO_M);
      const canLie =
        edge !== null &&
        edge.distance > LAWN_FROM_M &&
        !isWet(atX, atZ) &&
        lawns.some((ring) => isInRing(ring, atX, atZ)) &&
        !isOnPath(atX, atZ) &&
        isFree(atX, atZ) &&
        isLevel(atX, atZ);
      return canLie ? Math.atan2(edge.x - atX, edge.z - atZ) : null;
    },
  };
}
