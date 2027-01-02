/** A place on the ground. X points east, z points south, both in metres. */
export interface Point {
  x: number;
  z: number;
}

export const distanceBetween = (from: Point, to: Point): number => Math.hypot(to.x - from.x, to.z - from.z);

/** Direction from one place to another: 0 looks south (+z), a quarter turn looks east (+x). */
export const directionTo = (from: Point, to: Point): number => Math.atan2(to.x - from.x, to.z - from.z);

/** Turn of something that lies flat on a wall. Its right is the direction from one end to the other. */
export const directionOfWall = (from: Point, to: Point): number => Math.atan2(from.z - to.z, to.x - from.x);

/** The smaller turn from one direction to another, between -π and π. */
export const turnBetween = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Calls `isFree` every `step` metres between two places, the ends excluded. */
export function isLineFree(
  from: Point,
  to: Point,
  step: number,
  isFree: (x: number, z: number) => boolean,
): boolean {
  const length = distanceBetween(from, to);
  for (let along = step; along < length; along += step) {
    const share = along / length;
    if (!isFree(from.x + (to.x - from.x) * share, from.z + (to.z - from.z) * share)) return false;
  }
  return true;
}

/** East, up and south in metres, the order Three.js uses. */
export type Position = [x: number, y: number, z: number];

/** Coordinates along a line: `along` in its direction, `across` to the right of it. */
export class LineFrame implements Point {
  readonly x: number;
  readonly z: number;
  /** Direction with length 1 */
  readonly ux: number;
  readonly uz: number;

  constructor(start: Point, ux: number, uz: number) {
    this.x = start.x;
    this.z = start.z;
    this.ux = ux;
    this.uz = uz;
  }

  static between(from: Point, to: Point): LineFrame {
    const length = distanceBetween(from, to) || 0.01;
    return new LineFrame(from, (to.x - from.x) / length, (to.z - from.z) / length);
  }

  /** `turn` as for figures and vehicles: 0 looks north (-z), a quarter turn looks east (+x). */
  static facing(start: Point, turn: number): LineFrame {
    return new LineFrame(start, Math.sin(turn), -Math.cos(turn));
  }

  at(along: number, across: number, y: number): Position {
    return [this.x + this.ux * along - this.uz * across, y, this.z + this.uz * along + this.ux * across];
  }

  pointAt(along: number, across: number): Point {
    const [x, , z] = this.at(along, across, 0);
    return { x, z };
  }

  /** The same directions from another start. */
  shifted(along: number, across = 0): LineFrame {
    return new LineFrame(this.pointAt(along, across), this.ux, this.uz);
  }

  reversed(): LineFrame {
    return new LineFrame(this, -this.ux, -this.uz);
  }

  alongOf(x: number, z: number): number {
    return (x - this.x) * this.ux + (z - this.z) * this.uz;
  }

  acrossOf(x: number, z: number): number {
    return (z - this.z) * this.ux - (x - this.x) * this.uz;
  }
}

/** Is the place inside the outline? The outline is a flat list x, z, x, z and closes itself. */
export function isInOutline(outline: ArrayLike<number>, x: number, z: number): boolean {
  let isInside = false;
  let lastX = outline[outline.length - 2] ?? 0;
  let lastZ = outline[outline.length - 1] ?? 0;
  for (let i = 0; i + 1 < outline.length; i += 2) {
    const cornerX = outline[i] ?? 0;
    const cornerZ = outline[i + 1] ?? 0;
    const crossesRow = cornerZ > z !== lastZ > z;
    if (crossesRow && x < ((lastX - cornerX) * (z - cornerZ)) / (lastZ - cornerZ) + cornerX)
      isInside = !isInside;
    lastX = cornerX;
    lastZ = cornerZ;
  }
  return isInside;
}

export const clampToUnit = (share: number): number => Math.max(0, Math.min(1, share));
