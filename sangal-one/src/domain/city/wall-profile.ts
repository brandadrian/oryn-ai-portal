// Where the measured wall really stands behind a front that was drawn by hand. The two differ by a few centimetres.
import type { Position } from '../../shared/geometry';

/** Piece of the wall seen from above: how far along the front it starts and ends, and how far it stands out there */
export interface WallPiece {
  from: number;
  to: number;
  outFrom: number;
  outTo: number;
}

/** From x, z to x, z */
type Line = readonly [fromX: number, fromZ: number, toX: number, toZ: number];

/** A wall further away than this belongs to another house */
const SAME_WALL_M = 0.5;
const SHORTEST_M = 0.02;

/** Pieces of the wall behind a front. Distances along count from the middle of the front. */
export function wallPiecesBehind(
  [x, z, toX, toZ]: Line,
  triangles: readonly (readonly Position[])[],
): WallPiece[] {
  const length = Math.hypot(toX - x, toZ - z);
  const [right, down] = [(toX - x) / length, (toZ - z) / length];
  const pieces: WallPiece[] = [];
  for (const triangle of triangles) {
    const corners = triangle
      .map(([cornerX, , cornerZ]) => ({
        along: (cornerX - x) * right + (cornerZ - z) * down - length / 2,
        out: (cornerZ - z) * right - (cornerX - x) * down,
      }))
      .sort((first, second) => first.along - second.along);
    const [start, end] = [corners[0], corners.at(-1)];
    if (!start || !end || end.along - start.along < SHORTEST_M) continue;
    if (corners.some(({ out }) => Math.abs(out) > SAME_WALL_M)) continue;
    pieces.push({ from: start.along, to: end.along, outFrom: start.out, outTo: end.out });
  }
  return pieces;
}

const outAt = ({ from, to, outFrom, outTo }: WallPiece, along: number): number =>
  outFrom + ((along - from) / (to - from)) * (outTo - outFrom);

/** Cuts a stretch of the front where the wall behind it bends. Without a measured wall it lies on the front itself. */
export function followWall(pieces: readonly WallPiece[], from: number, to: number): WallPiece[] {
  const bends = pieces.flatMap((piece) => [piece.from, piece.to]).filter((bend) => bend > from && bend < to);
  const cuts = [from, ...bends.sort((first, second) => first - second), to];
  const strips: WallPiece[] = [];
  for (const [i, end] of cuts.slice(1).entries()) {
    const start = cuts[i] ?? from;
    if (end - start < SHORTEST_M) continue;
    const middle = (start + end) / 2;
    const behind = pieces.filter((piece) => piece.from <= middle && piece.to >= middle);
    const foremost = behind.sort((first, second) => outAt(second, middle) - outAt(first, middle))[0];
    strips.push({
      from: start,
      to: end,
      outFrom: foremost ? outAt(foremost, start) : 0,
      outTo: foremost ? outAt(foremost, end) : 0,
    });
  }
  return strips;
}
