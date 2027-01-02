// Which vehicles fit through a lane or a curve of the old town: the vehicle is moved along it in steps of a metre
import type { GapAt } from './lanes';
import { pointOnPath, type Segment } from './segment';
import type { VehicleType } from './vehicle';

export type FitType = Pick<VehicleType, 'wb' | 'hl' | 'hw' | 'bit'>;

function fitsAlong(path: readonly Segment[], from: number, to: number, t: FitType, gapAt: GapAt): boolean {
  for (let s = from; s <= to; s += 1) {
    const ahead = pointOnPath(path, s + t.wb / 2);
    const behind = pointOnPath(path, s - t.wb / 2);
    const dx = ahead.x - behind.x;
    const dz = ahead.z - behind.z;
    const l = Math.hypot(dx, dz) || 1;
    const mx = (ahead.x + behind.x) / 2;
    const mz = (ahead.z + behind.z) / 2;
    const e = t.hl - t.hw * 0.75;
    const n = Math.ceil(e / 1.1);
    for (let i = -n; i <= n; i++)
      if (gapAt(mx + ((dx / l) * e * i) / n, mz + ((dz / l) * e * i) / n) < t.hw + 0.02) return false;
  }
  return true;
}

/** Takes a vehicle bit away from segments that lead nowhere, until every segment leads on. */
export function pruneDeadEnds(segs: readonly Segment[], bit: number, afterEachRound?: () => void): void {
  for (let again = true; again;) {
    again = false;
    for (const s of segs)
      if (s.ok & bit && !s.exit && !s.to.some((o) => o.ok & bit)) {
        s.ok &= ~bit;
        again = true;
      }
    afterEachRound?.();
  }
}

export function markFits(segs: readonly Segment[], types: readonly FitType[], gapAt: GapAt): void {
  for (const t of types) {
    for (const s of segs) {
      const path = s.lane ? [s] : [s.prev, s, s.next].filter((p): p is Segment => !!p);
      const start = s.lane ? 0 : (s.prev?.len ?? 0);
      const isGood = s.lane
        ? fitsAlong(path, t.hl, s.len - t.hl, t, gapAt)
        : fitsAlong(path, start - 1, start + s.len + t.hl, t, gapAt);
      if (isGood && !(t.bit === 4 && (s.turn ?? 0) > 0.19)) s.ok |= t.bit;
    }
    pruneDeadEnds(segs, t.bit);
  }
}
