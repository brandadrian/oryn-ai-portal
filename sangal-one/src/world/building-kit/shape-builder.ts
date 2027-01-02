import type { Material } from 'three';
import type { LineFrame, Position } from '../../shared/geometry';
import { pictureArea, shadeColor, WHOLE_PICTURE, type Corners, type FaceBatch } from './face-batch';

/** Width, height and depth */
export type Size = readonly [width: number, height: number, depth: number];
/** Turns coordinates of an object into a place in the city */
export type Place = (across: number, up: number, along: number) => Position;
/** A part of an object, `at` is the middle of its underside */
export type BoxPart = readonly [at: Position, size: Size, color: number];

interface ShapeMaterials {
  /** Without a picture */
  plain: Material;
  /** Fades out towards the edge, for shadows and light on the floor */
  soft: Material;
}

interface Tube {
  height: number;
  radius: number;
  color: number;
  material?: Material;
}

const TUBE_SIDES = 18;
const RING_SIDES = 20;
const SOFT_SPOT_SIDES = 14;
/** Tubes are lighter on one side, because the underpass has no real light */
const TUBE_LIGHT_ANGLE = 0.8;

type Corner = readonly [x: number, y: number, z: number];
/** The sides of a box with their brightness. Corners: x and z from -1 to 1, y from 0 to 1 */
// prettier-ignore
const BOX_SIDES: readonly [brightness: number, corners: readonly [Corner, Corner, Corner, Corner]][] = [
  [0.97, [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]],
  [0.8, [[-1, 0, -1], [1, 0, -1], [1, 1, -1], [-1, 1, -1]]],
  [0.86, [[1, 0, -1], [1, 0, 1], [1, 1, 1], [1, 1, -1]]],
  [0.86, [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
  [1, [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]],
  [0.55, [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]]],
];
/** Edges of a square post, one after the other */
// prettier-ignore
const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const;

const SOFT_SPOT_PICTURE = [
  [0.5, 0.02],
  [0, 1],
  [1, 1],
  [1, 1],
] as const;

const circle = ([x, y, z]: Position, sides: number) => {
  return (radius: number, side: number, up = 0): Position => {
    const angle = (side / sides) * Math.PI * 2;
    return [x + radius * Math.sin(angle), y + up, z + radius * Math.cos(angle)];
  };
};

/** Simple bodies made of faces. */
export class ShapeBuilder {
  readonly #batch: FaceBatch;
  readonly #materials: ShapeMaterials;

  constructor(batch: FaceBatch, materials: ShapeMaterials) {
    this.#batch = batch;
    this.#materials = materials;
  }

  plain(color: number, ...corners: Corners): void {
    this.#batch.add(this.#materials.plain, corners, color);
  }

  /** Square post without top and bottom. */
  post([x, y, z]: Position, height: number, radius: number, color: number): void {
    const at = (i: number, j: number, up: number): Position => [x + i * radius, y + up, z + j * radius];
    for (const [index, [i, j]] of SQUARE.slice(1).entries()) {
      const [lastI, lastJ] = SQUARE[index] ?? [0, 0];
      this.plain(color, at(lastI, lastJ, 0), at(i, j, 0), at(i, j, height), at(lastI, lastJ, height));
    }
  }

  /** Flat ring. */
  ring(center: Position, inner: number, outer: number, color: number, sides = RING_SIDES): void {
    const at = circle(center, sides);
    for (let i = 0; i < sides; i++)
      this.plain(color, at(inner, i), at(outer, i), at(outer, i + 1), at(inner, i + 1));
  }

  tube(base: Position, { height, radius, color, material = this.#materials.plain }: Tube): void {
    const at = circle(base, TUBE_SIDES);
    for (let i = 0; i < TUBE_SIDES; i++) {
      const light = 0.84 + 0.16 * Math.sin((i / TUBE_SIDES) * Math.PI * 2 + TUBE_LIGHT_ANGLE);
      this.#batch.add(
        material,
        [at(radius, i), at(radius, i + 1), at(radius, i + 1, height), at(radius, i, height)],
        shadeColor(color, light),
        pictureArea(i / TUBE_SIDES, 0, (i + 1) / TUBE_SIDES, height / 3),
      );
    }
  }

  /** Round spot of light or shadow. */
  softSpot(center: Position, radius: number, color: number): void {
    const at = circle(center, SOFT_SPOT_SIDES);
    for (let i = 0; i < SOFT_SPOT_SIDES; i++) {
      const outer = at(radius, i + 1);
      this.#batch.add(
        this.#materials.soft,
        [at(0, i), at(radius, i), outer, outer],
        color,
        SOFT_SPOT_PICTURE,
      );
    }
  }

  /** Picture that can be read by someone who looks in the direction of the frame. */
  panel(
    frame: LineFrame,
    height: number,
    [halfWidth, halfHeight]: readonly [number, number],
    picture: Material,
  ) {
    const at = (i: number, j: number) => frame.at(0, i * halfWidth, height + j * halfHeight);
    this.#batch.add(picture, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], undefined, WHOLE_PICTURE);
  }

  box(place: Place, [[across, up, along], [width, height, depth], color]: BoxPart): void {
    const at = ([x, y, z]: Corner) =>
      place(across + (x * width) / 2, up + y * height, along + (z * depth) / 2);
    for (const [brightness, [first, second, third, fourth]] of BOX_SIDES)
      this.plain(shadeColor(color, brightness), at(first), at(second), at(third), at(fourth));
  }

  boxes(place: Place, parts: readonly BoxPart[]): void {
    for (const part of parts) this.box(place, part);
  }
}
