// A lane beside the middle line of a street: as close as possible to the wanted offset, with room to obstacles
import { smoothPath, type Coordinate } from './segment';

export type GapAt = (x: number, z: number) => number;

/** Point i of the line moved sideways by o, to the right of the direction of travel */
export function besideLine(line: readonly Coordinate[], i: number, obj: number): Coordinate {
  const count = line.length;
  const [angle, other] = line[Math.max(0, i - 1)] ?? [0, 0];
  const [cell, dist] = line[Math.min(count - 1, i + 1)] ?? [0, 0];
  const len = Math.hypot(cell - angle, dist - other) || 1;
  const [x, z] = line[i] ?? [0, 0];
  return [x - ((dist - other) / len) * obj, z + ((cell - angle) / len) * obj];
}

function offsets(lo: number, hi: number): number[] {
  const steps: number[] = [];
  for (let obj = lo; obj <= hi + 0.01; obj += 0.4) steps.push(obj);
  return steps;
}

/** Cost of offset o at a point with free space q */
const costOf = (obj: number, want: number, next: number) =>
  next < 1.3 ? 1e6 : (obj - want) ** 2 * 0.3 + (next < 1.75 ? (1.75 - next) * 9 : 0);

/** Dynamic programming over the offsets: changing the offset by one step costs 2.2 */
function bestOffsets(mid: readonly Coordinate[], steps: readonly number[], want: number, gapAt: GapAt) {
  let cost = steps.map(() => 0);
  const back: number[][] = [];
  for (let i = 0; i < mid.length; i++) {
    const next: number[] = [];
    const from: number[] = [];
    steps.forEach((obj, step) => {
      const cell = costOf(obj, want, gapAt(...besideLine(mid, i, obj)));
      let best = Infinity;
      let other = step;
      for (let j = Math.max(0, step - 1); j <= Math.min(steps.length - 1, step + 1); j++) {
        const entry = (cost[j] ?? 0) + (j === step ? 0 : 2.2);
        if (entry < best) {
          best = entry;
          other = j;
        }
      }
      next.push(cell + best);
      from.push(other);
    });
    cost = next;
    back.push(from);
  }
  return { cost, back };
}

/** The lane, or null if there is no room for it. */
export function laneBeside(
  mid: readonly Coordinate[],
  want: number,
  lo: number,
  hi: number,
  gapAt: GapAt,
): Coordinate[] | null {
  const steps = offsets(lo, hi);
  const { cost, back } = bestOffsets(mid, steps, want, gapAt);
  let step = cost.indexOf(Math.min(...cost));
  const isBad = (cost[step] ?? 0) >= 1e6;
  const out: number[] = [];
  for (let i = mid.length - 1; i >= 0; i--) {
    out[i] = steps[step] ?? 0;
    step = back[i]?.[step] ?? 0;
  }
  if (isBad) return null;
  const points = smoothPath(
    out.map((obj, i) => besideLine(mid, i, obj)),
    4,
  );
  return points.every((point) => gapAt(...point) >= 1.15) ? points : null;
}
