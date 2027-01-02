import type { Point } from '../../shared/geometry';

/** Converts between the city and the area in front of a goal, whose line is the local x axis. */
export class PitchFrame {
  readonly origin: Point;
  /** Direction out of the goal into the field. */
  readonly facing: number;

  constructor(origin: Point, facing: number) {
    this.origin = origin;
    this.facing = facing;
  }

  toWorld({ x, z }: Point): Point {
    const sin = Math.sin(this.facing);
    const cos = Math.cos(this.facing);
    return { x: this.origin.x + x * cos + z * sin, z: this.origin.z - x * sin + z * cos };
  }

  toLocal({ x, z }: Point): Point {
    const sin = Math.sin(this.facing);
    const cos = Math.cos(this.facing);
    const east = x - this.origin.x;
    const south = z - this.origin.z;
    return { x: east * cos - south * sin, z: east * sin + south * cos };
  }
}
