// Drawing along the oval: points on the rays from the pitch to the outer wall
import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { ColoredFaces, Uv } from '../place-kit/colored-faces';
import type { StadiumMaterials } from './materials';
import { CO, SI, Y0, point, toWorld, type Plan, type Spot } from './plan';

export const LOGE = 0.56;
export const DECK = 5.6;
export const SLAB = 3.5;
export const MESH = 18.4;
export const GAP = 20.5;
export const ROOF_O = 22.6;
export const ROOF_I = 23.5;
export const EDGE = 0.1;
export const GREEN = 0x0b7a3e;
export const STEEL = 0x33393d;
export const CONCRETE_LIGHT = 0xc9c7c0;

export const rake = (t: number): number => 1.1 + 17.9 * t;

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
    const { outline, inner, count } = plan;
    for (let i = 1; i <= count; i++) {
      const a = outline[i - 1] ?? [0, 0, 0];
      const b = outline[i % count] ?? [0, 0, 0];
      const c = inner[i - 1] ?? [0, 0];
      const d = inner[i % count] ?? [0, 0];
      this.#outer.push((this.#outer[i - 1] ?? 0) + Math.hypot(a[0] - b[0], a[1] - b[1]));
      this.#inner.push((this.#inner[i - 1] ?? 0) + Math.hypot(c[0] - d[0], c[1] - d[1]));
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
  uv(i: number, t: number): Spot {
    const q = this.plan.inner[i % this.count] ?? [0, 0];
    const p = this.outer(i);
    return [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t];
  }

  /** `y` above the pitch */
  pt(i: number, t: number, y: number): Position {
    return point(...this.uv(i, t), Y0 + y);
  }

  sx(i: number, t: number): number {
    return this.alongInner(i) * (1 - t) + this.alongOuter(i) * t;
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
    const k = i + 1;
    const l = Math.hypot((t1 - t0) * 24, y1 - y0) / sv;
    this.quad(material, color, {
      corners: [this.pt(i, t0, y0), this.pt(k, t0, y0), this.pt(k, t1, y1), this.pt(i, t1, y1)],
      uvs: [
        [this.sx(i, t0) / su, 0],
        [this.sx(k, t0) / su, 0],
        [this.sx(k, t1) / su, l],
        [this.sx(i, t1) / su, l],
      ],
    });
  }

  wall(
    material: Material,
    color: number,
    [i, t]: readonly [number, number],
    [y0, y1]: readonly [number, number],
    [su, sv]: readonly [number, number] = [4, 4],
  ): void {
    this.quad(material, color, {
      corners: [this.pt(i, t, y0), this.pt(i + 1, t, y0), this.pt(i + 1, t, y1), this.pt(i, t, y1)],
      uvs: [
        [this.sx(i, t) / su, y0 / sv],
        [this.sx(i + 1, t) / su, y0 / sv],
        [this.sx(i + 1, t) / su, y1 / sv],
        [this.sx(i, t) / su, y1 / sv],
      ],
    });
  }

  /** Bar from one point to another */
  bar(
    a: Position,
    b: Position,
    [width, height]: readonly [number, number],
    color: number,
    kind = 'part',
  ): void {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const l = Math.hypot(dx, dz);
    this.batch.part(
      kind,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [Math.hypot(l, b[1] - a[1]), height, width],
      [Math.atan2(-dz, dx), Math.atan2(b[1] - a[1], l)],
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

  world(u: number, v: number): [number, number] {
    return toWorld(u, v);
  }
}
