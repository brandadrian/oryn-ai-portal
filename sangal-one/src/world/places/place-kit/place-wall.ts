import type { Material } from 'three';
import type { Point, Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { ColoredFaces } from './colored-faces';

export type Size = readonly [width: number, height: number, depth: number];

export interface PlaceWallLine {
  from: Point;
  to: Point;
  /** Height of the foot and of the eave, absolute */
  base: number;
  eave: number;
  /** Highest point of the gable above the wall */
  ridge?: number;
  isStreet?: boolean;
  /** Stands on a lower part of the house */
  isRaised?: boolean;
}

/** One wall of a measured house: along it from its middle, up from its foot, out in front of it. */
export class PlaceWall {
  readonly from: Point;
  readonly to: Point;
  readonly length: number;
  readonly turn: number;
  readonly base: number;
  readonly eave: number;
  readonly ridge: number;
  readonly height: number;
  readonly isStreet: boolean;
  readonly isRaised: boolean;
  /** Middle of the wall */
  readonly centre: Point;

  constructor({ from, to, base, eave, ridge = eave, isStreet = false, isRaised = false }: PlaceWallLine) {
    this.from = from;
    this.to = to;
    this.length = Math.hypot(to.x - from.x, to.z - from.z);
    this.turn = Math.atan2(from.z - to.z, to.x - from.x);
    this.base = base;
    this.eave = eave;
    this.ridge = ridge;
    this.height = eave - base;
    this.isStreet = isStreet;
    this.isRaised = isRaised;
    this.centre = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 };
  }

  at(along: number, up: number, out = 0): Position {
    const { from, to, turn } = this;
    return [
      (from.x + to.x) / 2 + along * Math.cos(turn) + out * Math.sin(turn),
      this.base + up,
      (from.z + to.z) / 2 - along * Math.sin(turn) + out * Math.cos(turn),
    ];
  }

  /** Part of the facade kit, `up` measured from the foot. */
  part(
    batch: CityBatch,
    kind: string,
    [along, up, out]: Position,
    size: Size,
    { color, tilt = 0 }: { color?: number | undefined; tilt?: number | undefined } = {},
  ): void {
    batch.part(kind, this.at(along, up, out), size, [this.turn, tilt], color);
  }

  /** Face in front of the wall, the picture repeats every `across` and `up` metres. */
  face(
    faces: ColoredFaces,
    { material, color }: { material: Material; color: number },
    [left, right]: readonly [number, number],
    [bottom, top]: readonly [number, number],
    { out = 0.05, across = 4, up = across }: { out?: number; across?: number; up?: number } = {},
  ): void {
    faces.quad(
      material,
      color,
      [
        this.at(left, bottom, out),
        this.at(right, bottom, out),
        this.at(right, top, out),
        this.at(left, top, out),
      ],
      [
        [left / across, bottom / up],
        [right / across, bottom / up],
        [right / across, top / up],
        [left / across, top / up],
      ],
    );
  }
}
