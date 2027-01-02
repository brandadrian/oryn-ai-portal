import type { Solid } from '../../domain/city/tile';
import type { StopAt } from '../../domain/transit/timetable';
import type { Track } from '../../domain/transit/track';
import type { TrackPiece, TunnelMouth } from '../../domain/transit/track-tiles';
import type { TileContent } from '../../domain/transit/tile-shaping';

/** A stop with its facts for the drawing: 0 in the street, 1 low platform, 2 high platform */
export interface RailStop extends StopAt {
  kind: number;
  outer: number;
}

/** A road of a tile: kind of road and the path in centimetres from the middle of the tile */
export type TileRoad = readonly [unknown, string, unknown, unknown, readonly number[]];

/** A map tile as far as the railway uses it */
export interface RailTile extends TileContent {
  key: string;
  /** Boxes [x from, x to, z from, z to, ring] of buildings */
  solids: Solid[];
  roads: readonly TileRoad[];
}

/** What the railway needs from the rest of the game */
export interface RailWorld {
  tileKey: (x: number, z: number) => string;
  inRing: (ring: ArrayLike<number>, x: number, z: number) => boolean;
  /** True where a building stands */
  isInFootprint: (x: number, z: number) => boolean;
  /** True where a place of the city district blocks */
  isDistrictSolid: (x: number, z: number) => boolean;
  /** Something the player cannot walk through */
  addObstacle: (x: number, z: number, radius: number) => void;
  /** Width unit of a kind of road, see the road styles */
  roadWidth: (kind: string) => number;
  /** Distance of a place to a line segment, all in centimetres */
  lineGap: (segment: readonly [number, number, number, number], x: number, z: number) => number;
  /** A strip that can be walked on, between two places at two heights */
  addStrip: (line: {
    from: [number, number];
    to: [number, number];
    heights: [number, number];
    halfWidth: number;
  }) => void;
}

/** One platform piece of 4 points along a track */
export interface PlatformPiece {
  stop: RailStop;
  direction: number;
  /** 1 right, -1 left in the direction of travel */
  side: number;
  from: number;
  until: number;
  /** Width where the platform starts and where it ends, in metres */
  inner: number;
  outer: number;
  isLow: boolean;
  isMiddle: boolean;
  hasRoof: boolean;
  /** -1 at the start of the platform, 1 at the end, else 0 */
  end: number;
  tile: string;
  hasSign: boolean;
}

/** Everything the drawing shares: tracks and what was worked out from them */
export interface RailScene {
  tracks: Track[];
  /** 1 where the second track does not exist because it falls together with the first, per direction */
  single: [Uint8Array, Uint8Array];
  twin: Int32Array;
  crossing: Uint8Array[];
  stops: RailStop[];
  platforms: PlatformPiece[];
  mouths: TunnelMouth[];
  pieces: Map<string, TrackPiece[]>;
  /** Places where a road crosses the track */
  crossings: readonly (readonly [number, number])[];
  world: RailWorld;
  /** Height of the overhead wire above the rails */
  wireHeight: number;
  isOnRails: (x: number, z: number) => boolean;
}
