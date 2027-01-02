/**
 * A person who walks to and fro on a straight line from (X, Z) to (U, V). The short capital names are
 * those of the figures in the former scripts, which other scripts still set.
 */
export interface PathWalker {
  X: number;
  Z: number;
  U: number;
  V: number;
  /** Length of the line. */
  L: number;
  /** Start of the walk within the round trip, 0 to 1. */
  offset: number;
  /** Metres per second. */
  speed: number;
  /** Time lost while waiting, in milliseconds. */
  lag?: number;
  turn?: boolean;
  /** Sits on a bench; such a person has no speed */
  sits?: boolean;
  /** Stands with a glass in the right hand, as in front of a bar */
  holdsGlass?: boolean;
  /** Belongs to a busy place and stays there */
  isPlaced?: boolean;
}

export interface PathPosition {
  /** Place in the round trip, 0 to 2. Above 1 the person walks back. */
  phase: number;
  x: number;
  z: number;
  /** Walking cycle angle of the legs. */
  step: number;
}

const STEPS_PER_METRE = 4.8;

/** A person who waited long enough turns around: the time lost is set so that the walk runs backwards. */
export function turnAround(walker: PathWalker, now: number): void {
  if (!walker.turn || !walker.speed) return;
  walker.turn = false;
  const rate = (0.001 * walker.speed) / walker.L;
  const phase = ((now - (walker.lag ?? 0)) * rate + walker.offset * 2) % 2;
  walker.lag = (walker.lag ?? 0) - (2 - 2 * phase) / rate;
}

export function pathPosition(walker: PathWalker, now: number): PathPosition {
  const { X, Z, U, V, L, offset, speed } = walker;
  const phase = (((((now - (walker.lag ?? 0)) * 0.001 * speed) / L + offset * 2) % 2) + 2) % 2;
  const along = phase > 1 ? 2 - phase : phase;
  return {
    phase,
    x: X + (U - X) * along,
    z: Z + (V - Z) * along,
    step: phase * L * STEPS_PER_METRE,
  };
}
