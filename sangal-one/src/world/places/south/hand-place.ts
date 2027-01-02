import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { Size } from '../../building-kit/shape-builder';
import { addSolid, type SouthTile } from './south-tile';

/** A place in its own direction: u to the right, y the height above the sea, w to the front */
export type Local = readonly [u: number, y: number, w: number];
/** Height and depth of a beam */
export type BeamSize = readonly [height: number, depth: number];
type Range = readonly [from: number, to: number];

const WHITE = 0xffffff;
const WALL_PICTURE_M = 2;

/** Beam from one point to another, lying in the direction between them */
export function drawBeam(
  batch: CityBatch,
  from: Position,
  to: Position,
  [height, depth]: BeamSize,
  color: number,
): void {
  const x = to[0] - from[0];
  const y = to[1] - from[1];
  const z = to[2] - from[2];
  const flat = Math.hypot(x, z);
  batch.part(
    'part',
    [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
    [Math.hypot(flat, y), height, depth],
    [Math.atan2(-z, x), Math.atan2(y, flat)],
    color,
  );
}

/** Draws by hand in the coordinates of a place. The heights are absolute, nothing is lifted onto the ground. */
export class HandPlace {
  readonly #cos: number;
  readonly #sin: number;

  constructor(
    readonly batch: CityBatch,
    readonly x: number,
    readonly z: number,
    readonly turn: number,
  ) {
    this.#cos = Math.cos(turn);
    this.#sin = Math.sin(turn);
  }

  at(along: number, y: number, deep: number): Position {
    return [this.x + along * this.#cos + deep * this.#sin, y, this.z - along * this.#sin + deep * this.#cos];
  }

  #world([along2, y, deep2]: Local): Position {
    return this.at(along2, y, deep2);
  }

  /** Box of the facade kit, `turn` is added to the direction of the place */
  box(at: Local, size: Size, color: number, tilt = 0, turn = 0): void {
    this.batch.part('part', this.#world(at), size, [this.turn + turn, tilt], color);
  }

  /** Any part of the facade kit */
  part(kind: string, at: Local, size: Size, color = WHITE, turn = 0): void {
    this.batch.part(kind, this.#world(at), size, [this.turn + turn, 0], color);
  }

  beam(from: Local, to: Local, size: BeamSize, color: number): void {
    drawBeam(this.batch, this.#world(from), this.#world(to), size, color);
  }

  quad(
    material: Material,
    [first, second, third, fourth]: readonly [Local, Local, Local, Local],
    across = 1,
    up = 1,
  ): void {
    this.batch.quad(
      material,
      [this.#world(first), this.#world(second), this.#world(third), this.#world(fourth)],
      across,
      up,
    );
  }

  triangle(
    material: Material,
    [first, second, third]: readonly [Local, Local, Local],
    uvs?: readonly number[],
  ): void {
    this.batch.triangle(material, [this.#world(first), this.#world(second), this.#world(third)], uvs);
  }

  /** Face across u at the depth w, `metres` is the width of one picture */
  wall(material: Material, [u0, u1]: Range, [y0, y1]: Range, deep3: number, metres = WALL_PICTURE_M): void {
    this.batch.quad(
      material,
      [this.at(u0, y0, deep3), this.at(u1, y0, deep3), this.at(u1, y1, deep3), this.at(u0, y1, deep3)],
      Math.abs(u1 - u0) / metres,
      Math.abs(y1 - y0) / metres,
    );
  }

  /** Face across w at u */
  side(material: Material, along3: number, [y0, y1]: Range, [w0, w1]: Range, metres = WALL_PICTURE_M): void {
    this.batch.quad(
      material,
      [this.at(along3, y0, w0), this.at(along3, y0, w1), this.at(along3, y1, w1), this.at(along3, y1, w0)],
      Math.abs(w1 - w0) / metres,
      Math.abs(y1 - y0) / metres,
    );
  }

  /** The rectangle cannot be walked through */
  solid(tile: SouthTile, [u0, u1]: Range, [w0, w1]: Range): void {
    addSolid(
      tile,
      [
        [u0, w0],
        [u1, w0],
        [u1, w1],
        [u0, w1],
      ].map(([along4 = 0, deep4 = 0]) => {
        const point = this.at(along4, 0, deep4);
        return [point[0], point[2]] as const;
      }),
    );
  }
}
