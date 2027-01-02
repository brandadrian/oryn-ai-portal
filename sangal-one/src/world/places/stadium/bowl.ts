// Drawing along the oval: points on the rays from the pitch to the outer wall
import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { ColoredFaces, Uv } from '../place-kit/colored-faces';
import type { StadiumMaterials } from './materials';
import { CO, SI, Y0, point, toWorld, type Plan, type Spot } from './plan';

const COLUMN = 'stadiumColumn';
export const LOGE = 0.56;
/** Terrace at the foot of the stands */
export const DECK = 0.23;
export const MESH = 15.4;
export const GAP = 19.7;
export const ROOF_O = 22.6;
export const ROOF_I = 23.5;
export const EDGE = 0.1;
export const GREEN = 0x0b7a3e;
export const STEEL = 0x33393d;
export const CONCRETE_LIGHT = 0xc9c7c0;

export const rake = (tile: number): number => 1.1 + 17.9 * tile;

export interface Quad {
  corners: readonly [Position, Position, Position, Position];
  uvs?: readonly [Uv, Uv, Uv, Uv];
}

export interface Strip {
  /** Share of the way from the pitch to the wall, at the lower and upper edge */
  t: readonly [number, number];
  y: readonly [number, number];
  picture?: readonly [su: number, sv: number];
}

/** Everything that the parts of the stadium share while it is drawn */
export class Bowl {
  readonly #outer: number[] = [0];
  readonly #inner: number[] = [0];

  constructor(
    readonly tools: PlaceTools,
    readonly batch: CityBatch,
    readonly faces: ColoredFaces,
    readonly plan: Plan,
    readonly materials: StadiumMaterials,
  ) {
    // Boxes of the batch are lifted onto the ground, parts keep their height
    const { parts, materials: surfaces } = tools.kit;
    parts[COLUMN] ??= [tools.shapes.cylinder, surfaces.plain];
    const { outline, inner, count } = plan;
    for (let i = 1; i <= count; i++) {
      const first = outline[i - 1] ?? [0, 0, 0];
      const second = outline[i % count] ?? [0, 0, 0];
      const third = inner[i - 1] ?? [0, 0];
      const fourth = inner[i % count] ?? [0, 0];
      this.#outer.push((this.#outer[i - 1] ?? 0) + Math.hypot(first[0] - second[0], first[1] - second[1]));
      this.#inner.push((this.#inner[i - 1] ?? 0) + Math.hypot(third[0] - fourth[0], third[1] - fourth[1]));
    }
  }

  get count(): number {
    return this.plan.count;
  }

  outer(i: number): readonly [number, number, number] {
    return this.plan.outline[i % this.count] ?? [0, 0, 0];
  }

  /** Is this side part of the main stand in the north */
  isMain = (i: number): boolean => this.outer(i)[1] < -62 && this.outer(i + 1)[1] < -62;

  alongOuter(i: number): number {
    return this.#outer[i] ?? 0;
  }

  alongInner(i: number): number {
    return this.#inner[i] ?? 0;
  }

  /** On ray i: t = 0 at the pitch, t = 1 at the outer wall */
  uv(i: number, tile2: number): Spot {
    const item = this.plan.inner[i % this.count] ?? [0, 0];
    const point2 = this.outer(i);
    return [item[0] + (point2[0] - item[0]) * tile2, item[1] + (point2[1] - item[1]) * tile2];
  }

  /** `y` above the pitch */
  pt(i: number, tile3: number, y: number): Position {
    return point(...this.uv(i, tile3), Y0 + y);
  }

  sx(i: number, tile4: number): number {
    return this.alongInner(i) * (1 - tile4) + this.alongOuter(i) * tile4;
  }

  quad(material: Material, color: number, { corners, uvs }: Quad): void {
    this.faces.quad(material, color, corners, uvs);
  }

  band(
    material: Material,
    color: number,
    i: number,
    { t: [t0, t1], y: [y0, y1], picture: [su, sv] = [4, 4] }: Strip,
  ): void {
    const step = i + 1;
    const length = Math.hypot((t1 - t0) * 24, y1 - y0) / sv;
    this.quad(material, color, {
      corners: [this.pt(i, t0, y0), this.pt(step, t0, y0), this.pt(step, t1, y1), this.pt(i, t1, y1)],
      uvs: [
        [this.sx(i, t0) / su, 0],
        [this.sx(step, t0) / su, 0],
        [this.sx(step, t1) / su, length],
        [this.sx(i, t1) / su, length],
      ],
    });
  }

  wall(
    material: Material,
    color: number,
    [i, tile5]: readonly [number, number],
    [y0, y1]: readonly [number, number],
    [su, sv]: readonly [number, number] = [4, 4],
  ): void {
    this.quad(material, color, {
      corners: [
        this.pt(i, tile5, y0),
        this.pt(i + 1, tile5, y0),
        this.pt(i + 1, tile5, y1),
        this.pt(i, tile5, y1),
      ],
      uvs: [
        [this.sx(i, tile5) / su, y0 / sv],
        [this.sx(i + 1, tile5) / su, y0 / sv],
        [this.sx(i + 1, tile5) / su, y1 / sv],
        [this.sx(i, tile5) / su, y1 / sv],
      ],
    });
  }

  /** Bar from one point to another */
  bar(
    first2: Position,
    second2: Position,
    [width, height]: readonly [number, number],
    color: number,
    kind = 'part',
  ): void {
    const dx = second2[0] - first2[0];
    const dz = second2[2] - first2[2];
    const length2 = Math.hypot(dx, dz);
    this.batch.part(
      kind,
      [(first2[0] + second2[0]) / 2, (first2[1] + second2[1]) / 2, (first2[2] + second2[2]) / 2],
      [Math.hypot(length2, second2[1] - first2[1]), height, width],
      [Math.atan2(-dz, dx), Math.atan2(second2[1] - first2[1], length2)],
      color,
    );
  }

  /** Box of the facade kit on the pitch frame, turned with the pitch unless given */
  part(
    at: Position,
    size: readonly [number, number, number],
    color: number,
    turn = Math.atan2(SI, CO),
  ): void {
    this.batch.part('part', at, size, turn, color);
  }

  /** Round column of concrete between two heights */
  column([along, across]: Spot, [foot, top]: readonly [number, number], diameter: number): void {
    const size = [diameter, top - foot, diameter] as const;
    this.batch.part(COLUMN, point(along, across, (foot + top) / 2), size, 0, 0xa9aaa6);
  }

  world(along2: number, value: number): [number, number] {
    return toWorld(along2, value);
  }
}
