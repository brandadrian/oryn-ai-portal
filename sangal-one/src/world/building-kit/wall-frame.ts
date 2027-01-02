import { directionOfWall, type Point, type Position } from '../../shared/geometry';
import { Color, type Material } from 'three';
import type { CityBatch } from './city-batch';
import type { Size } from './shape-builder';

export interface WallLine {
  from: Point;
  to: Point;
  /** Height of its foot */
  base: number;
  /** Height of the lower edge of the roof */
  eave: number;
}
/** Metres to the right of the middle, above the foot and out of the wall */
export type WallPlace = readonly [along: number, up: number, out: number];
/** Lower and upper value */
export type Span = readonly [from: number, to: number];

/** Colours in content files are texts such as #a1b2c3. */
export const colorNumber = (color: string | number): number => new Color(color).getHex();

/** Draws on one wall with coordinates of this wall. `lift` moves everything a little out of the wall. */
export class WallFrame {
  readonly length: number;
  /** Height from the foot to the roof */
  readonly height: number;
  /** Direction for parts that lie flat on the wall */
  readonly turn: number;
  readonly base: number;
  readonly batch: CityBatch;
  readonly #middle: Point;
  readonly #lift: number;

  constructor(batch: CityBatch, { from, to, base, eave }: WallLine, lift = 0) {
    this.batch = batch;
    this.length = Math.hypot(to.x - from.x, to.z - from.z);
    this.turn = directionOfWall(from, to);
    this.base = base;
    this.height = eave - base;
    this.#middle = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 };
    this.#lift = lift;
  }

  at(along: number, up: number, out = 0): Position {
    const { x, z } = this.#middle;
    const [sine, cosine, distance] = [Math.sin(this.turn), Math.cos(this.turn), out + this.#lift];
    return [x + along * cosine + distance * sine, this.base + up, z - along * sine + distance * cosine];
  }

  /** Part of the facade kit that lies on the wall, tilted to the side if needed. */
  part(kind: string, place: WallPlace, size: Size, color?: number, tilt = 0): void {
    this.batch.part(kind, this.at(...place), size, [this.turn, tilt], color);
  }

  /** Box whose front face lies `front` metres before the wall, other parts are placed by their middle. */
  block([along, up, front]: WallPlace, size: Size, color: string | number, kind = 'part'): void {
    this.part(kind, [along, up, front - size[2] / 2], size, colorNumber(color));
  }

  /** Upright face parallel to the wall. `repeat` is how often the picture is shown across and up. */
  face(material: Material, along: Span, [bottom, top]: Span, out: number, repeat?: Span): void {
    this.slope(material, along, [bottom, out], [top, out], repeat);
  }

  /** Face that leans out of the wall, such as an awning. Both edges are given as height and distance. */
  slope(
    material: Material,
    [left, right]: Span,
    [bottom, bottomOut]: Span,
    [top, topOut]: Span,
    [across, upwards]: Span = [1, 1],
  ): void {
    this.batch.quad(
      material,
      [
        this.at(left, bottom, bottomOut),
        this.at(right, bottom, bottomOut),
        this.at(right, top, topOut),
        this.at(left, top, topOut),
      ],
      across,
      upwards,
    );
  }
}
