import type { Position } from '../../../shared/geometry';

/** A place in the world, x and z */
export type Spot = [x: number, z: number];
/** A place in the grid of the tracks: along the tracks and across them */
export type TrackSpot = [along: number, across: number];

/** Mouth of an underpass: nothing stands in it */
export interface Opening {
  from: readonly [number, number];
  to: readonly [number, number];
  width: number;
}

const OPENING_MARGIN_M = 0.2;
const OPENING_REACH_M = 3.2;

/**
 * Grid of the tracks: along runs to the north-east, across towards the tracks,
 * the origin is the east corner of the station building.
 */
export class TrackGrid {
  readonly #originX: number;
  readonly #originZ: number;
  readonly #alongX: number;
  readonly #alongZ: number;
  readonly #acrossX: number;
  readonly #acrossZ: number;
  readonly #openings: readonly Opening[];
  /** Turn of a box that stands square to the tracks */
  readonly turn: number;

  constructor(
    {
      origin: [x, z],
      along: [alongX, alongZ],
    }: { origin: readonly [number, number]; along: readonly [number, number] },
    openings: readonly Opening[],
  ) {
    this.#originX = x;
    this.#originZ = z;
    this.#alongX = alongX;
    this.#alongZ = alongZ;
    this.#acrossX = alongZ;
    this.#acrossZ = -alongX;
    this.turn = Math.atan2(-alongZ, alongX);
    this.#openings = openings;
  }

  /** From the grid to the world */
  spot(along: number, across: number): Spot {
    return [
      this.#originX + along * this.#alongX + across * this.#acrossX,
      this.#originZ + along * this.#alongZ + across * this.#acrossZ,
    ];
  }

  /** From the grid to the world, at an absolute height */
  position(along: number, across: number, y: number): Position {
    const [x, z] = this.spot(along, across);
    return [x, y, z];
  }

  /** From the world to the grid */
  trackSpot(x: number, z: number): TrackSpot {
    return [
      (x - this.#originX) * this.#alongX + (z - this.#originZ) * this.#alongZ,
      (x - this.#originX) * this.#acrossX + (z - this.#originZ) * this.#acrossZ,
    ];
  }

  /** True in the mouth of an underpass, with a margin of radius around the place */
  isInOpening(x: number, z: number, radius = 0.4): boolean {
    return this.#openings.some(({ from: [fromX, fromZ], to: [toX, toZ], width }) => {
      const length = Math.hypot(toX - fromX, toZ - fromZ);
      const unitX = (toX - fromX) / length;
      const unitZ = (toZ - fromZ) / length;
      const along = (x - fromX) * unitX + (z - fromZ) * unitZ;
      const aside = Math.abs((z - fromZ) * unitX - (x - fromX) * unitZ);
      return (
        along > -radius - OPENING_MARGIN_M &&
        along < length + OPENING_REACH_M + radius &&
        aside < width / 2 + OPENING_MARGIN_M + radius
      );
    });
  }
}
