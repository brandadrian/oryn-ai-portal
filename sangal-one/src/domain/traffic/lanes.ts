// A lane beside the middle line of a street: as close as possible to the wanted offset, with room to obstacles
import { smoothPath, type Coordinate } from './segment';

export type GapAt = (x: number, z: number) => number;

/** Point i of the line moved sideways by o, to the right of the direction of travel */
export function besideLine(line: readonly Coordinate[], i: number, o: number): Coordinate {
  const n = line.length;
  const [a, b] = line[Math.max(0, i - 1)] ?? [0, 0];
  const [c, d] = line[Math.min(n - 1, i + 1)] ?? [0, 0];
  const l = Math.hypot(c - a, d - b) || 1;
  const [x, z] = line[i] ?? [0, 0];
  return [x - ((d - b) / l) * o, z + ((c - a) / l) * o];
}

function offsets(lo: number, hi: number): number[] {
  const steps: number[] = [];
  for (let o = lo; o <= hi + 0.01; o += 0.4) steps.push(o);
  return steps;
}

/** Cost of offset o at a point with free space q */
const costOf = (o: number, want: number, q: number) =>
  q < 1.3 ? 1e6 : (o - want) ** 2 * 0.3 + (q < 1.75 ? (1.75 - q) * 9 : 0);

/** Dynamic programming over the offsets: changing the offset by one step costs 2.2 */
function bestOffsets(mid: readonly Coordinate[], steps: readonly number[], want: number, gapAt: GapAt) {
  let cost = steps.map(() => 0);
  const back: number[][] = [];
  for (let i = 0; i < mid.length; i++) {
    const next: number[] = [];
    const from: number[] = [];
    steps.forEach((o, k) => {
      const c = costOf(o, want, gapAt(...besideLine(mid, i, o)));
      let best = Infinity;
      let b = k;
      for (let j = Math.max(0, k - 1); j <= Math.min(steps.length - 1, k + 1); j++) {
        const e = (cost[j] ?? 0) + (j === k ? 0 : 2.2);
        if (e < best) {
          best = e;
          b = j;
        }
      }
      next.push(c + best);
      from.push(b);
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
  let k = cost.indexOf(Math.min(...cost));
  const isBad = (cost[k] ?? 0) >= 1e6;
  const out: number[] = [];
  for (let i = mid.length - 1; i >= 0; i--) {
    out[i] = steps[k] ?? 0;
    k = back[i]?.[k] ?? 0;
  }
  if (isBad) return null;
  const points = smoothPath(
    out.map((o, i) => besideLine(mid, i, o)),
    4,
  );
  return points.every((p) => gapAt(...p) >= 1.15) ? points : null;
}
