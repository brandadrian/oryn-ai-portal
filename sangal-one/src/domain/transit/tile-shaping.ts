import type { CityTile } from '../city/tile';
import type { Track } from './track';
import { POINT_CODE, type TrackPiece } from './track-tiles';

/** The ground of a tile as a grid of heights in centimetres */
export interface TileGrid {
  x0: number;
  z0: number;
  /** Points per side */
  size: number;
  /** Metres between two points */
  step: number;
  ground: number[] | Int16Array | Int32Array;
}

/** Content of a tile that may lie on the track; every entry starts with a place in centimetres from the middle or in metres */
export interface TileContent {
  cx: number;
  cz: number;
  trees: CityTile['trees'];
  trunks: CityTile['trunks'];
  rails: CityTile['rails'];
}

/** Distance from the track up to which the ground is shaped, in metres */
const SHAPED = 12;
/** Up to this distance the ground is flat at the height of the track bed */
const FLAT = 6.2;
/** Points around a track point that are looked at */
const REACH = 3;

/** How deep the bed lies below the rail top: at a crossing the road reaches the rail */
const bedDepth = (isCrossing: boolean): number => (isCrossing ? 0.06 : 0.36);

interface Reach {
  near: Float32Array;
  target: Float32Array;
}

/** The grid points around one point of the track take its height if it is the closest track so far. */
function claimPoints(
  grid: TileGrid,
  reach: Reach,
  point: { x: number; z: number; height: number },
  isOutsideHill: (x: number, z: number) => boolean,
): void {
  const { size, step } = grid;
  const column = Math.round((point.x - grid.x0) / step);
  const row = Math.round((point.z - grid.z0) / step);
  for (let down = Math.max(0, row - REACH); down <= Math.min(size - 1, row + REACH); down++)
    for (let across = Math.max(0, column - REACH); across <= Math.min(size - 1, column + REACH); across++) {
      const x = grid.x0 + across * step;
      const z = grid.z0 + down * step;
      const gap = Math.hypot(x - point.x, z - point.z);
      if (gap < (reach.near[down * size + across] ?? 99) && isOutsideHill(x, z)) {
        reach.near[down * size + across] = gap;
        reach.target[down * size + across] = point.height;
      }
    }
}

/** The ground takes the height of the bed near the track and softly less further away. */
function blendGround(grid: TileGrid, reach: Reach): void {
  for (let index = 0; index < grid.size * grid.size; index++) {
    const gap = reach.near[index] ?? 99;
    if (gap >= SHAPED) continue;
    const share = gap < FLAT ? 1 : 1 - (gap - FLAT) / 5.8;
    const current = grid.ground[index] ?? 0;
    grid.ground[index] = current + Math.round(((reach.target[index] ?? 0) * 100 - current) * share);
  }
}

/** Brings the ground along the own roadbed to the height of the track bed and softly back to the terrain. */
export function shapeGround(
  grid: TileGrid,
  roadbed: ReadonlySet<number>,
  tracks: readonly Track[],
  context: { crossing: readonly Uint8Array[]; isOutsideHill: (x: number, z: number) => boolean },
): void {
  const { size } = grid;
  const reach: Reach = {
    near: new Float32Array(size * size).fill(99),
    target: new Float32Array(size * size),
  };
  for (const code of roadbed) {
    const direction = code >= POINT_CODE ? 1 : 0;
    const i = code % POINT_CODE;
    const track = tracks[direction];
    if (!track) continue;
    const height = (track.y[i] ?? 0) - bedDepth(context.crossing[direction]?.[i] === 1);
    claimPoints(grid, reach, { x: track.x[i] ?? 0, z: track.z[i] ?? 0, height }, context.isOutsideHill);
  }
  blendGround(grid, reach);
}

/** Takes away what does not belong on the track: painted rails of the tile, trees and trunks on the rails. */
export function clearTileTrack(tile: TileContent, isOnRails: (x: number, z: number) => boolean): void {
  tile.rails = tile.rails.filter(([, path]) => {
    for (let i = 0; i < path.length; i += 2)
      if (!isOnRails(tile.cx + (path[i] ?? 0) / 100, tile.cz + (path[i + 1] ?? 0) / 100)) return true;
    return false;
  });
  const isFree = (x: number, z: number): boolean =>
    !(
      isOnRails(x, z) ||
      isOnRails(x + 1, z) ||
      isOnRails(x - 1, z) ||
      isOnRails(x, z + 1) ||
      isOnRails(x, z - 1)
    );
  tile.trees = tile.trees.filter(([x, z]) => isFree(tile.cx + x / 100, tile.cz + z / 100));
  tile.trunks = tile.trunks.filter(([x, z]) => isFree(x, z));
}

/** In the street the track follows the terrain of the tile: two parts terrain at the point, one at the middle to the point before. */
export function followTerrain(
  track: Track,
  piece: TrackPiece,
  isInTile: (index: number) => boolean,
  heightAt: (x: number, z: number) => number,
): void {
  for (let i = piece.from; i < piece.until; i++) {
    if (track.kind[i] || !isInTile(i)) continue;
    const x = track.x[i] ?? 0;
    const z = track.z[i] ?? 0;
    const before = Math.max(0, i - 1);
    const midX = (x + (track.x[before] ?? 0)) / 2;
    const midZ = (z + (track.z[before] ?? 0)) / 2;
    track.y[i] = (heightAt(x, z) * 2 + heightAt(midX, midZ)) / 3;
  }
}
