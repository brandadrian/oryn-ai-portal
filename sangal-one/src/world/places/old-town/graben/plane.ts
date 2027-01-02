import type { BufferGeometry, Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { EastSite, SurveyedWall } from '../east-tools';
import type { LetterBoard } from './letters';

export type Vec3 = readonly [along: number, up: number, out: number];
export type Extent = readonly [width: number, height: number, depth: number];

export interface Writing {
  font?: string;
  spacing?: number;
}

/** Plane of a wall: `along` to the right from its middle, `up` is the real height, `out` to the front. */
export class Plane {
  readonly length: number;
  readonly turn: number;
  /** Height of the foot */
  readonly base: number;
  /** Height of the eaves, made equal for some walls of a house */
  eave: number;
  readonly #site: EastSite;
  readonly #letters: LetterBoard;
  readonly #middle: readonly [number, number];
  readonly #sine: number;
  readonly #cosine: number;

  constructor(
    site: EastSite,
    letters: LetterBoard,
    [x, z, endX, endZ]: readonly [number, number, number, number],
    [base, eave]: readonly [number, number],
  ) {
    this.#site = site;
    this.#letters = letters;
    this.length = Math.hypot(endX - x, endZ - z);
    this.turn = Math.atan2(z - endZ, endX - x);
    this.#sine = Math.sin(this.turn);
    this.#cosine = Math.cos(this.turn);
    this.#middle = [(x + endX) / 2, (z + endZ) / 2];
    this.base = base;
    this.eave = eave;
  }

  static of(site: EastSite, letters: LetterBoard, wall: SurveyedWall): Plane {
    const [x, z, endX, endZ, base, eave] = wall;
    return new Plane(site, letters, [x, z, endX, endZ], [base, eave]);
  }

  at3(along: number, up: number, out = 0): Position {
    return [
      this.#middle[0] + along * this.#cosine + out * this.#sine,
      up,
      this.#middle[1] - along * this.#sine + out * this.#cosine,
    ];
  }

  /** Place on the ground */
  at(along: number, out: number): [number, number] {
    const [x, , z] = this.at3(along, 0, out);
    return [x, z];
  }

  part(place: Vec3, [width, height, depth]: Extent, color?: number, kind = 'part', tilt = 0): void {
    this.#site.batch.part(kind, this.at3(...place), [width, height, depth], [this.turn, tilt], color);
  }

  /** Part that is turned away from the wall by `angle` */
  side(place: Vec3, size: Extent, color: number, kind: string, angle: number): void {
    this.#site.batch.part(kind, this.at3(...place), size, [this.turn + angle, 0], color);
  }

  /** Face from `from` to `to` and from `low` to `high`, the picture every three metres if not given */
  quad(
    material: Material,
    [from, to]: readonly [number, number],
    [low, high]: readonly [number, number],
    out: number,
    [across, up]: readonly [number, number] = [(to - from) / 3, (high - low) / 3],
  ): void {
    this.#site.batch.quad(
      material,
      [this.at3(from, low, out), this.at3(to, low, out), this.at3(to, high, out), this.at3(from, high, out)],
      across,
      up,
    );
  }

  /** Text of height `height` with its middle at `along`, `up`. Returns the width. */
  text(text: string, [along, up, out]: Vec3, height: number, color: string, writing: Writing = {}): number {
    const { font = '600 $ Arial', spacing = 0 } = writing;
    const word = this.#letters.word(text, color, font, spacing);
    const halfWidth = (word.ratio * height * 1.3) / 2;
    const halfHeight = height * 0.65;
    const lowerLeft = this.at3(along - halfWidth, up - halfHeight, out);
    const lowerRight = this.at3(along + halfWidth, up - halfHeight, out);
    const upperRight = this.at3(along + halfWidth, up + halfHeight, out);
    const upperLeft = this.at3(along - halfWidth, up + halfHeight, out);
    const { left, right, bottom, top } = word;
    const { material } = this.#letters;
    this.#site.batch.triangle(
      material,
      [lowerLeft, lowerRight, upperRight],
      [left, bottom, right, bottom, right, top],
    );
    this.#site.batch.triangle(
      material,
      [lowerLeft, upperRight, upperLeft],
      [left, bottom, right, top, left, top],
    );
    return halfWidth * 2;
  }

  /** Body standing at `along`, `out`; `up` is its middle above the ground */
  box([along, up, out]: Vec3, size: Extent, color: number, body?: BufferGeometry, angle = 0): void {
    const [x, , z] = this.at3(along, 0, out);
    this.#site.batch.box([x, up, z], size, color, this.turn + angle, body);
  }

  /** Height of the ground */
  foot(along: number, out: number): number {
    const [x, , z] = this.at3(along, 0, out);
    return this.#site.tools.groundAt(x, z);
  }

  /** Flat area on the ground from `from` to `to` and from `near` to `far` out of the wall */
  ground(
    material: Material,
    [from, to]: readonly [number, number],
    [near, far]: readonly [number, number],
    [across, up]: readonly [number, number] = [(to - from) / 2, (far - near) / 2],
  ): void {
    this.#site.batch.quad(
      material,
      [
        this.at3(from, 0.02, near),
        this.at3(from, 0.02, far),
        this.at3(to, 0.02, far),
        this.at3(to, 0.02, near),
      ],
      up,
      across,
    );
  }

  stop(along: number, out: number, radius: number): void {
    const [x, z] = this.at(along, out);
    this.#site.tools.addObstacle({ x, z }, radius);
  }
}
