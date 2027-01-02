// Where the walls of an underpass stand. They leave a gap wherever another room or a way begins
import { distanceBetween, LineFrame, type Point } from '../../shared/geometry';
import { heightOn, type Floor } from '../levels/level-map';

const SAMPLE_STEP_M = 0.25;
const MAX_PIECE_M = 2;
/** Floors with a smaller difference in height belong together */
const SAME_HEIGHT_M = 1;

export interface WallLine {
  from: Point;
  to: Point;
  /** Height of the floor along the wall */
  bottom: (along: number) => number;
  /** The room or way the wall belongs to */
  floor: Floor;
}

export interface WallPiece {
  start: number;
  end: number;
  /** Side of the line on which the floor lies: 1 is right, -1 is left */
  innerSide: 1 | -1;
}

/** Does another room or way continue at this place, outside the own floor? */
function leadsElsewhere({ x, z }: Point, height: number, own: Floor, floors: readonly Floor[]): boolean {
  if (heightOn(own, x, z) !== null) return false;
  return floors.some((floor) => {
    const other = floor === own ? null : heightOn(floor, x, z);
    return other !== null && Math.abs(other - height) < SAME_HEIGHT_M;
  });
}

function splitRun(start: number, end: number): { start: number; end: number }[] {
  const pieces = [];
  for (let from = start; from < end - 0.01; from += MAX_PIECE_M)
    pieces.push({ start: from, end: Math.min(end, from + MAX_PIECE_M) });
  return pieces;
}

/** The closed parts of a wall, cut into pieces of at most two metres. */
export function findWallPieces(wall: WallLine, floors: readonly Floor[]): WallPiece[] {
  const length = distanceBetween(wall.from, wall.to);
  const frame = LineFrame.between(wall.from, wall.to);
  const count = Math.max(1, Math.round(length / SAMPLE_STEP_M));
  const isGap = (sample: number): boolean => {
    const along = ((sample + 0.5) * length) / count;
    return [-SAMPLE_STEP_M, SAMPLE_STEP_M].some((across) =>
      leadsElsewhere(frame.pointAt(along, across), wall.bottom(along), wall.floor, floors),
    );
  };

  const pieces = [];
  let runStart: number | null = null;
  for (let sample = 0; sample <= count; sample++) {
    const isClosed = sample < count && !isGap(sample);
    if (isClosed) runStart ??= sample;
    else if (runStart !== null) {
      pieces.push(...splitRun((runStart * length) / count, (sample * length) / count));
      runStart = null;
    }
  }
  return pieces.map((piece) => {
    const { x, z } = frame.pointAt((piece.start + piece.end) / 2, 0.3);
    return { ...piece, innerSide: heightOn(wall.floor, x, z) === null ? -1 : 1 };
  });
}
