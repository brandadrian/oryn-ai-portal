import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { Site } from './site';

const START: Position = [61.1, 8.45, 278.4];
const ALONG = [0.696, 0.718] as const;
const ACROSS = [-0.718, 0.696] as const;
const SLOPE = 0.228;
export const TRACK_M = 21;
export const YAW = Math.atan2(-ALONG[1], ALONG[0]);

/** Along the track, across (+ to the brook), upright to the rails */
export type Spot = readonly [along: number, across: number, up: number];

/** The inclined plane of the funicular */
export class Slope {
  readonly #cos = Math.cos(Math.atan(SLOPE));
  readonly #sin = Math.sin(Math.atan(SLOPE));
  readonly #site: Site;

  constructor(site: Site) {
    this.#site = site;
  }

  at(along: number, across = 0, up = 0): Position {
    const run = along * this.#cos - up * this.#sin;
    return [
      START[0] + ALONG[0] * run + ACROSS[0] * across,
      START[1] + along * this.#sin + up * this.#cos,
      START[2] + ALONG[1] * run + ACROSS[1] * across,
    ];
  }

  bar(from: Spot, to: Spot, height: number, width: number, color: number): void {
    this.#site.south.beam(this.at(...from), this.at(...to), height, width, color);
  }

  face(
    material: Material,
    [first, second, third, fourth]: readonly [Spot, Spot, Spot, Spot],
    across = 1,
    up = 1,
  ): void {
    this.#site.batch.quad(
      material,
      [this.at(...first), this.at(...second), this.at(...third), this.at(...fourth)],
      across,
      up,
    );
  }

  /** Part of the facade kit that stands upright at a point of the slope, turned with the track */
  part([x, y, z]: Position, size: readonly [number, number, number], color: number): void {
    this.#site.batch.part('part', [x, y, z], [...size], YAW, color);
  }
}
