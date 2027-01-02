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
/** Ground for a towel: even, not steep, and only falling along the towel */
const HALF_TOWEL_M = 0.9;
const UNEVEN_M = 0.07;
const STEEPEST_M = 0.55;
const ASKEW_M = 0.16;

export interface PondWorld {
  tileAt: (x: number, z: number) => TileView | undefined;
  /** A jetty, the ducks or the kiosk are here */
  isTaken: (x: number, z: number) => boolean;
  isFree: (x: number, z: number) => boolean;
  groundAt: (x: number, z: number) => number;
}

const AROUND = [-1, 0, 1];

export function pondGround(
  { x, z, radius }: Place,
  { tileAt, isTaken, isFree, groundAt }: PondWorld,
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
  const canLieAt = (atX: number, atZ: number, angle: number) => {
    const [dx, dz] = [Math.sin(angle) * HALF_TOWEL_M, Math.cos(angle) * HALF_TOWEL_M];
    const middle = groundAt(atX, atZ);
    const [feet, head] = [groundAt(atX + dx, atZ + dz), groundAt(atX - dx, atZ - dz)];
    const [left, right] = [groundAt(atX + dz, atZ - dx), groundAt(atX - dz, atZ + dx)];
    return (
      Math.abs((feet + head) / 2 - middle) < UNEVEN_M &&
      Math.abs((left + right) / 2 - middle) < UNEVEN_M &&
      Math.abs(head - feet) < STEEPEST_M &&
      Math.abs(left - right) < ASKEW_M
    );
  };
  return {
    level: shore.level,
    isOpen: (atX, atZ) =>
      isInside(atX, atZ) &&
      !isTaken(atX, atZ) &&
      rafts.every(([raftX, raftZ]) => Math.hypot(raftX - atX, raftZ - atZ) > RAFT_M),
    lawnTo: (atX, atZ) => {
      const edge = findShore(pond, atX, atZ, LAWN_TO_M);
      const canLie =
        edge !== null &&
        edge.distance > LAWN_FROM_M &&
        !isWet(atX, atZ) &&
        lawns.some((ring) => isInRing(ring, atX, atZ)) &&
        !isOnPath(atX, atZ) &&
        !isTaken(atX, atZ) &&
        isFree(atX, atZ);
      if (!canLie) return null;
      const angle = Math.atan2(edge.x - atX, edge.z - atZ);
      return canLieAt(atX, atZ, angle) ? angle : null;
    },
  };
}
