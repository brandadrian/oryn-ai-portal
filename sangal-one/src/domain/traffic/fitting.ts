// Which vehicles fit through a lane or a curve of the old town: the vehicle is moved along it in steps of a metre
import type { GapAt } from './lanes';
import { pointOnPath, type Segment } from './segment';
import type { VehicleType } from './vehicle';

export type FitType = Pick<VehicleType, 'wb' | 'hl' | 'hw' | 'bit'>;

function fitsAlong(
  path: readonly Segment[],
  from: number,
  to: number,
  along: FitType,
  gapAt: GapAt,
): boolean {
  for (let side = from; side <= to; side += 1) {
    const ahead = pointOnPath(path, side + along.wb / 2);
    const behind = pointOnPath(path, side - along.wb / 2);
    const dx = ahead.x - behind.x;
    const dz = ahead.z - behind.z;
    const len = Math.hypot(dx, dz) || 1;
    const mx = (ahead.x + behind.x) / 2;
    const mz = (ahead.z + behind.z) / 2;
    const entry = along.hl - along.hw * 0.75;
    const count = Math.ceil(entry / 1.1);
    for (let i = -count; i <= count; i++)
      if (
        gapAt(mx + ((dx / len) * entry * i) / count, mz + ((dz / len) * entry * i) / count) <
        along.hw + 0.02
      )
        return false;
  }
  return true;
}

/** Takes a vehicle bit away from segments that lead nowhere, until every segment leads on. */
export function pruneDeadEnds(segs: readonly Segment[], bit: number, afterEachRound?: () => void): void {
  for (let again = true; again;) {
    again = false;
    for (const seg of segs)
      if (seg.ok & bit && !seg.exit && !seg.to.some((seg) => seg.ok & bit)) {
        seg.ok &= ~bit;
        again = true;
      }
    afterEachRound?.();
  }
}

export function markFits(segs: readonly Segment[], types: readonly FitType[], gapAt: GapAt): void {
  for (const along of types) {
    for (const seg of segs) {
      const path = seg.lane ? [seg] : [seg.prev, seg, seg.next].filter((seg): seg is Segment => !!seg);
      const start = seg.lane ? 0 : (seg.prev?.len ?? 0);
      const isGood = seg.lane
        ? fitsAlong(path, along.hl, seg.len - along.hl, along, gapAt)
        : fitsAlong(path, start - 1, start + seg.len + along.hl, along, gapAt);
      if (isGood && !(along.bit === 4 && (seg.turn ?? 0) > 0.19)) seg.ok |= along.bit;
    }
    pruneDeadEnds(segs, along.bit);
  }
}
