import { Color, type Material, type Object3D } from 'three';
import type { Position } from '../../../../shared/geometry';
import { addMesh, createGeometry } from '../../../rendering/meshes';

interface Lot {
  position: number[];
  normal: number[];
  uv: number[];
  color: number[];
}

const PICTURE_M = 3;

/** Collects shaped faces with a colour per corner, one mesh per material. */
export class ShapedFaces {
  readonly #lots = new Map<Material, Lot>();
  readonly #colors = new Map<number, Color>();

  lotOf(material: Material): Lot {
    let lot = this.#lots.get(material);
    if (!lot) {
      lot = { position: [], normal: [], uv: [], color: [] };
      this.#lots.set(material, lot);
    }
    return lot;
  }

  colorOf(color: number): Color {
    let tone = this.#colors.get(color);
    if (!tone) {
      tone = new Color(color);
      this.#colors.set(color, tone);
    }
    return tone;
  }

  /** Flat polygon, as a fan of triangles from its first corner. The picture lies on the wall or on the ground. */
  polygon(material: Material, color: number, corners: readonly Readonly<Position>[]): void {
    const lot = this.lotOf(material);
    const [first, second, third] = corners;
    if (!first || !second || !third) return;
    const [ex, ey, ez] = [second[0] - first[0], second[1] - first[1], second[2] - first[2]];
    const [fx, fy, fz] = [third[0] - first[0], third[1] - first[1], third[2] - first[2]];
    let normal = [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx];
    const length = Math.hypot(...normal);
    if (length < 1e-6) return;
    normal = normal.map((value) => value / length);
    const [nx = 0, , nz = 0] = normal;
    const flat = Math.hypot(nx, nz);
    const { r, g, b } = this.colorOf(color);
    for (let i = 1; i < corners.length - 1; i++)
      for (const corner of [first, corners[i], corners[i + 1]]) {
        if (!corner) continue;
        lot.position.push(...corner);
        lot.normal.push(...normal);
        lot.color.push(r, g, b);
        lot.uv.push(
          ...(flat > 0.5
            ? [(corner[0] * nz - corner[2] * nx) / flat / PICTURE_M, corner[1] / PICTURE_M]
            : [corner[0] / PICTURE_M, corner[2] / PICTURE_M]),
        );
      }
  }

  /** One mesh per material, in the order the materials were first used. */
  addTo(parent: Object3D): void {
    for (const [material, lot] of this.#lots) {
      const geometry = createGeometry({
        position: lot.position,
        normal: lot.normal,
        uv: lot.uv,
        color: lot.color,
      });
      addMesh(parent, geometry, material);
    }
  }
}
