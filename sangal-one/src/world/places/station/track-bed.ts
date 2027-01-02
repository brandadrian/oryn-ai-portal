// Track on the ground: ballast with sleepers and both rails
import type { Position } from '../../../shared/geometry';
import { BED, GROUND_REPEAT_M } from './platform-pictures';
import { pictureFace } from './platform-slab-view';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import type { Spot } from './track-grid';

const RAIL = 0x8d8479;
const PIECE_M = 2.5;
const BED_HALF_M = 1.45;
const GAUGE_HALF_M = 0.74;
const LIFT_M = 0.05;
const RAIL_LIFT_M = 0.11;

/** A straight piece of track: its ends, its length and where it begins on its line */
export interface RailPiece {
  from: Spot;
  to: Spot;
  length: number;
  start: number;
}

/** Point beside the middle of the track, on the ground there */
function beside(
  site: StationSite,
  { from, to, length }: RailPiece,
  share: number,
  aside: number,
  up: number,
): Position {
  const x = from[0] + (to[0] - from[0]) * share - ((to[1] - from[1]) / length) * aside;
  const z = from[1] + (to[1] - from[1]) * share + ((to[0] - from[0]) / length) * aside;
  return [x, site.groundAt(x, z) + up, z];
}

/** Ballast and sleepers. `layer` keeps tracks that run into each other apart */
export function drawTrackBed(site: StationSite, look: StationLook, piece: RailPiece, layer: number): void {
  const { length, start } = piece;
  const count = Math.max(1, Math.round(length / PIECE_M));
  const up = LIFT_M + layer;
  const [low, high] = BED;
  const middle = (low + high) / 2;
  for (let i = 0; i < count; i++) {
    const [first, last] = [i / count, (i + 1) / count];
    const [x, , z] = beside(site, piece, (first + last) / 2, 0, 0);
    if (!site.isMine(x, z)) continue;
    const [left, right] = [first, last].map((share) => (start + share * length) / GROUND_REPEAT_M) as [
      number,
      number,
    ];
    for (const [inner, outer, bottom, top] of [
      [-BED_HALF_M, 0, low, middle],
      [0, BED_HALF_M, middle, high],
    ] as const)
      pictureFace(
        site,
        look.materials.platformGround,
        [
          beside(site, piece, first, inner, up),
          beside(site, piece, last, inner, up),
          beside(site, piece, last, outer, up),
          beside(site, piece, first, outer, up),
        ],
        [left, bottom, right, top],
      );
  }
}

/** Both rails of steel */
export function drawRails(site: StationSite, piece: RailPiece): void {
  const count = Math.max(1, Math.round(piece.length / 5));
  for (let i = 0; i < count; i++)
    for (const aside of [-GAUGE_HALF_M, GAUGE_HALF_M])
      site.rod(
        beside(site, piece, i / count, aside, RAIL_LIFT_M),
        beside(site, piece, (i + 1) / count, aside, RAIL_LIFT_M),
        0.1,
        RAIL,
      );
}
