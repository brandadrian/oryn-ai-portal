import { createRandomFor } from '../../../shared/random';
import { shadeColor } from '../../building-kit/face-batch';
import type { WallPlane } from './wall-plane';

/** Opening that stays free of stones, arched when `radius` is set */
export interface FreeSpan {
  along: number;
  half: number;
  bottom: number;
  top: number;
  /** The opening narrows over this height below its top, like a round arch */
  arch?: number;
}

export interface RoughFoot {
  bottom: number;
  top: number;
  rows: number;
  color: number;
  /** Distance from the plane; measured at each stone when undefined */
  out?: number | undefined;
}

type Gap = [from: number, to: number];

const STONE_M = 1.05;
const SHORTEST_M = 0.12;
const JOINT_M = 0.035;
/** Part of a stone inside the wall */
const SUNK_M = 0.06;
const DEPTH_M = { least: 0.07, more: 0.1 };
const SHADE = { least: 0.9, more: 0.16 };

/** Half width of an opening between two heights */
function halfAt({ half, bottom, top, arch }: FreeSpan, low: number, high: number): number {
  if (high <= bottom || low >= top) return 0;
  if (!arch || low <= top - arch) return half;
  const share = (low - (top - arch)) / arch;
  return half * Math.sqrt(Math.max(0, 1 - share * share));
}

/** Parts of a row that no opening takes */
function freeGaps(length: number, spans: readonly FreeSpan[], low: number, high: number): Gap[] {
  const taken = spans
    .map((span): Gap => {
      const half = halfAt(span, low, high);
      return [span.along - half, span.along + half];
    })
    .filter(([from, to]) => to > from)
    .sort((one, other) => one[0] - other[0]);
  const gaps: Gap[] = [];
  let from = -length / 2;
  for (const [start, end] of taken) {
    if (start - from > SHORTEST_M) gaps.push([from, start]);
    from = Math.max(from, end);
  }
  if (length / 2 - from > SHORTEST_M) gaps.push([from, length / 2]);
  return gaps;
}

/** Cuts a gap into stones; every other row starts with half a stone, so that no joints meet */
function stonesIn([from, to]: Gap, isShifted: boolean): Gap[] {
  const count = Math.max(1, Math.round((to - from) / STONE_M));
  const width = (to - from) / count;
  const inner = Array.from(
    { length: isShifted ? count : count - 1 },
    (_, i) => from + (i + (isShifted ? 0.5 : 1)) * width,
  );
  const cuts = [from, ...inner, to];
  return cuts.slice(1).map((cut, i): Gap => [cuts[i] ?? from, cut]);
}

/** Rows of rough hewn blocks with open joints. They stand out unevenly, so each one throws light and shade. */
export function drawRoughStones(
  plane: WallPlane,
  { bottom, top, rows, color, out }: RoughFoot,
  spans: readonly FreeSpan[] = [],
): void {
  const random = createRandomFor(Math.round(plane.length * 100) + rows);
  const height = (top - bottom) / rows;
  plane.site.later(() => {
    for (let row = 0; row < rows; row++) {
      const low = bottom + row * height;
      for (const [from, to] of freeGaps(plane.length, spans, low, low + height)) {
        for (const [start, end] of stonesIn([from, to], row % 2 === 1)) {
          const along = (start + end) / 2;
          const width = end - start;
          const depth = DEPTH_M.least + random() * DEPTH_M.more;
          const wall = out ?? plane.depth(along, low + height / 2, width * 0.9);
          plane.add(
            'trim',
            [along, low + height / 2, wall + depth / 2 - SUNK_M / 2],
            [width - JOINT_M, height - JOINT_M, depth + SUNK_M],
            shadeColor(color, SHADE.least + random() * SHADE.more),
          );
        }
      }
    }
  });
}
