import type { RailContent } from '../../content/schemas/rail';
import { nearestIndex, trackAlong, TRACK_KIND, type Track } from './track';

/** A stretch of track inside one map tile: direction of the track and the points from the first up to the last */
export interface TrackPiece {
  direction: number;
  from: number;
  until: number;
}

/** A tunnel mouth: the point and 1 if the tunnel lies ahead, -1 if it lies behind */
export type TunnelMouth = [index: number, into: 1 | -1];

/** Name of the tile that holds a place */
export type TileAt = (x: number, z: number) => string;

/** The track cut into the tiles it runs through; every piece ends on the first point of the next tile. */
export function planPieces(tracks: readonly Track[], tileAt: TileAt): Map<string, TrackPiece[]> {
  const pieces = new Map<string, TrackPiece[]>();
  const tileOfPoint = (track: Track, i: number): string => tileAt(track.x[i] ?? 0, track.z[i] ?? 0);
  tracks.forEach((track, direction) => {
    let from = 0;
    let tile = tileOfPoint(track, 0);
    for (let i = 0; i < track.count; i++) {
      const next = i < track.count - 1 ? tileOfPoint(track, i + 1) : null;
      if (next === tile) continue;
      const list = pieces.get(tile) ?? [];
      list.push({ direction, from, until: Math.min(track.count - 1, i + 1) });
      pieces.set(tile, list);
      from = i + 1;
      tile = next ?? tile;
    }
  });
  return pieces;
}

/** Number of a point of a track as one number, so that both tracks fit in one set */
export const POINT_CODE = 1e5;

/** For every tile the points of an own roadbed that lie within 14 m of it, so that the tile shapes its ground. */
export function tilesAroundRoadbed(tracks: readonly Track[], tileAt: TileAt): Map<string, Set<number>> {
  const around = new Map<string, Set<number>>();
  tracks.forEach((track, direction) => {
    for (let i = 0; i < track.count; i++) {
      if (track.kind[i] !== TRACK_KIND.roadbed) continue;
      for (const across of [-14, 14])
        for (const down of [-14, 14]) {
          const key = tileAt((track.x[i] ?? 0) + across, (track.z[i] ?? 0) + down);
          const set = around.get(key) ?? new Set<number>();
          set.add(direction * POINT_CODE + i);
          around.set(key, set);
        }
    }
  });
  return around;
}

/** 1 for the points of an own roadbed next to a crossing of a road with the track */
export function crossingFlags(tracks: readonly Track[], crossings: RailContent['crossings']): Uint8Array[] {
  return tracks.map((track) => {
    const flags = new Uint8Array(track.count);
    for (const [x, z] of crossings) {
      const i = nearestIndex(track, { x, z });
      if (Math.hypot((track.x[i] ?? 0) - x, (track.z[i] ?? 0) - z) >= 7) continue;
      for (let step = -3; step < 4; step++)
        if (track.kind[i + step] === TRACK_KIND.roadbed) flags[i + step] = 1;
    }
    return flags;
  });
}

/** Where the track goes into a tunnel and where it comes out */
export function tunnelMouths(track: Track): TunnelMouth[] {
  const mouths: TunnelMouth[] = [];
  for (let i = 1; i < track.count; i++) {
    const inside = track.kind[i] === TRACK_KIND.tunnel;
    if (inside !== (track.kind[i - 1] === TRACK_KIND.tunnel)) mouths.push([i, inside ? 1 : -1]);
  }
  return mouths;
}

/** True for places that do not lie in the hill above a tunnel mouth. */
export function outsideHill(track: Track, mouths: readonly TunnelMouth[]): (x: number, z: number) => boolean {
  return (x, z) =>
    mouths.every(([index, into]) => {
      const [dirX, dirZ] = trackAlong(track, index);
      const dx = x - (track.x[index] ?? 0);
      const dz = z - (track.z[index] ?? 0);
      return Math.hypot(dx, dz) > 40 || (dx * dirX + dz * dirZ) * into < 1;
    });
}

/** Where the old town already has track and wire: between its two gates. Tracks are told apart by index. */
export function marketHasTrack(track: Track, index: number, direction: number): boolean {
  const x = track.x[index] ?? 0;
  const z = track.z[index] ?? 0;
  return direction === 0 ? x > -337.6 && !(x > 202.5 && z > 9.5) : x > -339.3 && !(x > 209 && z > -6.7);
}

/** Wire in the old town: the part between the gates */
export const marketHasWire = (track: Track, index: number): boolean =>
  (track.x[index] ?? 0) > -215 && (track.x[index] ?? 0) < 125;
