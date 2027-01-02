import type { BufferGeometry, Material, Mesh } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { Span } from '../../../building-kit/wall-frame';
import type { Size } from '../../../building-kit/shape-builder';
import { addMesh } from '../../../rendering/meshes';
import type { MarketSite } from './market-site';

/** Metres to the right of the middle, above the foot and out of the wall */
export type FacePlace = readonly [along: number, up: number, out?: number];
/** From x, z to x, z */
export type FaceLine = readonly [fromX: number, fromZ: number, toX: number, toZ: number];
/** Middle part of a wall that stands out: from, to and how far */
export type Step = readonly [from: number, to: number, out: number];
type Color = number | string;

/** Draws on a wall of a house at the market square, with coordinates of this wall */
export class MarketFace {
  readonly length: number;
  readonly turn: number;
  readonly site: MarketSite;
  readonly #line: FaceLine;
  readonly #base: number;
  readonly #lumps: string;
  readonly #step: Step | undefined;

  /** `lumps` names the group of small parts that this wall adds to */
  constructor(site: MarketSite, line: FaceLine, base: number, lumps: string, step?: Step) {
    const [x, z, toX, toZ] = line;
    this.site = site;
    this.#line = line;
    this.#base = base;
    this.#lumps = lumps;
    this.#step = step;
    this.length = Math.hypot(toX - x, toZ - z);
    this.turn = Math.atan2(z - toZ, toX - x);
  }

  at(along: number, up: number, out = 0): Position {
    const [x, z, toX, toZ] = this.#line;
    const step = this.#step;
    let distance = out;
    if (step && along >= step[0] && along <= step[1]) distance += step[2];
    return [
      (x + toX) / 2 + along * Math.cos(this.turn) + distance * Math.sin(this.turn),
      this.#base + up,
      (z + toZ) / 2 - along * Math.sin(this.turn) + distance * Math.cos(this.turn),
    ];
  }

  /** Part of the facade kit that lies on the wall */
  part([along, up, out]: FacePlace, size: Size, color?: number, tilt = 0, kind = 'part'): void {
    this.site.batch.part(kind, this.at(along, up, out), size, [this.turn, tilt], color);
  }

  /** Small body with its middle at `place`, turned like the wall */
  lump(
    body: BufferGeometry,
    [along, up, out]: FacePlace,
    size: Size,
    color: Color,
    [tilt, nod]: readonly [number?, number?] = [],
  ): void {
    this.site.lumps.add(this.#lumps, body, [this.at(along, up, out), size], color, [this.turn, tilt, nod]);
  }

  rod(from: FacePlace, to: FacePlace, radius: number, color: Color, body?: BufferGeometry): void {
    this.site.lumps.rod(this.#lumps, [this.at(...from), this.at(...to)], radius, color, body);
  }

  /** Flat shape directly into the joined faces, which saves draw calls */
  sheet(shape: BufferGeometry, material: Material, [along, up, out]: FacePlace): void {
    const positions = shape.attributes.position;
    const uvs = shape.attributes.uv;
    const indices = shape.index?.array;
    if (!positions || !uvs || !indices) return;
    for (let i = 0; i < indices.length; i += 3) {
      const corners = [indices[i] ?? 0, indices[i + 1] ?? 0, indices[i + 2] ?? 0];
      const [first, second, third] = corners.map((j) =>
        this.at(along + positions.getX(j), up + positions.getY(j), out),
      );
      if (first && second && third)
        this.site.batch.triangle(
          material,
          [first, second, third],
          corners.flatMap((j) => [uvs.getX(j), uvs.getY(j)]),
        );
    }
  }

  mesh<Shape extends BufferGeometry>(
    shape: Shape,
    material: Material,
    place: FacePlace,
  ): Mesh<Shape, Material> {
    const mesh = addMesh(this.site.scene, shape, material, this.at(...place));
    mesh.rotation.y = this.turn;
    return mesh;
  }

  /** Upright face from left to right and bottom to top, `out` before the wall */
  quad(
    material: Material,
    [left, right]: Span,
    [bottom, top]: Span,
    out: number,
    [across, up]: Span = [1, 1],
  ): void {
    this.site.batch.quad(
      material,
      [
        this.at(left, bottom, out),
        this.at(right, bottom, out),
        this.at(right, top, out),
        this.at(left, top, out),
      ],
      across,
      up,
    );
  }
}
