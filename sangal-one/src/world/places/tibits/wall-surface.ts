import type { Point, Position } from '../../../shared/geometry';
import { directionOfWall } from '../../../shared/geometry';

/** Lower and upper value */
export type Span = readonly [from: number, to: number];

/** Front that stone is laid on, straight or round. `along` runs to the right as seen from the street. */
export interface WallSurface {
  /** Left and right end */
  readonly ends: Span;
  /** `up` counts from the foot of the house, `out` towards the street */
  at: (along: number, up: number, out: number) => Position;
  /** Turn of a body that lies flat on the wall */
  turnAt: (along: number) => number;
  /** Places at which a long face has to bend, with both ends */
  bendsOf: (span: Span) => number[];
}

/** Straight front, `along` is 0 at its left end. */
export class FlatSurface implements WallSurface {
  readonly ends: Span;
  readonly #from: Point;
  readonly #foot: number;
  readonly #turn: number;

  constructor(from: Point, to: Point, foot: number) {
    this.#from = from;
    this.#foot = foot;
    this.#turn = directionOfWall(from, to);
    this.ends = [0, Math.hypot(to.x - from.x, to.z - from.z)];
  }

  at(along: number, up: number, out: number): Position {
    const [sine, cosine] = [Math.sin(this.#turn), Math.cos(this.#turn)];
    return [
      this.#from.x + along * cosine + out * sine,
      this.#foot + up,
      this.#from.z - along * sine + out * cosine,
    ];
  }

  turnAt(): number {
    return this.#turn;
  }

  bendsOf(span: Span): number[] {
    return [...span];
  }
}

export interface Circle {
  centre: Point;
  radius: number;
  /** Turn of the middle, where `along` is 0 */
  facing: number;
  /** Part of the circle that is used, as an angle */
  sweep: number;
}

/** Longest straight piece of a round wall, short enough to look round from nearby */
const PIECE_M = 0.36;

/** Round front, `along` is the way on the wall itself and 0 in the middle. */
export class RoundSurface implements WallSurface {
  readonly ends: Span;
  readonly #circle: Circle;
  readonly #foot: number;

  constructor(circle: Circle, foot: number) {
    this.#circle = circle;
    this.#foot = foot;
    const half = (circle.radius * circle.sweep) / 2;
    this.ends = [-half, half];
  }

  at(along: number, up: number, out: number): Position {
    const { centre, radius } = this.#circle;
    const turn = this.turnAt(along);
    return [
      centre.x + (radius + out) * Math.sin(turn),
      this.#foot + up,
      centre.z + (radius + out) * Math.cos(turn),
    ];
  }

  turnAt(along: number): number {
    return this.#circle.facing + along / this.#circle.radius;
  }

  bendsOf([from, to]: Span): number[] {
    const pieces = Math.max(1, Math.ceil((to - from) / PIECE_M));
    return Array.from({ length: pieces + 1 }, (_, i) => from + ((to - from) * i) / pieces);
  }
}
