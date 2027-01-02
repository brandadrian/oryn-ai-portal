import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Material,
  type Mesh,
  type Object3D,
} from 'three';
import type { Position } from '../../../shared/geometry';
import { WHOLE_PICTURE, type Corners, type UvCorners } from '../../building-kit/face-batch';
import { addMesh } from '../../rendering/meshes';

export type Uv = readonly [u: number, v: number];

interface Lot {
  positions: number[];
  uvs: number[];
  colors: number[];
}

/**
 * Faces of a hand-built place with a colour per face. All faces of one material become one body,
 * the materials keep the order of their first face.
 */
export class ColoredFaces {
  readonly #lots = new Map<Material, Lot>();
  readonly #colors = new Map<number, Color>();

  triangle(
    material: Material,
    color: number,
    corners: readonly [Position, Position, Position],
    uvs: readonly [Uv, Uv, Uv],
  ): void {
    let lot = this.#lots.get(material);
    if (!lot) {
      lot = { positions: [], uvs: [], colors: [] };
      this.#lots.set(material, lot);
    }
    const tone = this.#colorOf(color);
    for (let i = 0; i < 3; i++) {
      lot.positions.push(...(corners[i] ?? [0, 0, 0]));
      lot.uvs.push(...(uvs[i] ?? [0, 0]));
      lot.colors.push(tone.r, tone.g, tone.b);
    }
  }

  /** Corners in order around the face, the picture from corner to corner unless given. */
  quad(material: Material, color: number, corners: Corners, uvs: UvCorners = WHOLE_PICTURE): void {
    const [first, second, third, fourth] = corners;
    const [uvFirst, uvSecond, uvThird, uvFourth] = uvs;
    this.triangle(material, color, [first, second, third], [uvFirst, uvSecond, uvThird]);
    this.triangle(material, color, [first, third, fourth], [uvFirst, uvThird, uvFourth]);
  }

  /** Adds one body per material and starts again empty. */
  addTo(parent: Object3D, castsShadow = true): Mesh[] {
    const meshes: Mesh[] = [];
    for (const [material, lot] of this.#lots) {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute(lot.positions, 3));
      geometry.setAttribute('uv', new Float32BufferAttribute(lot.uvs, 2));
      geometry.setAttribute('color', new Float32BufferAttribute(lot.colors, 3));
      geometry.computeVertexNormals();
      const mesh = addMesh(parent, geometry, material);
      mesh.castShadow = castsShadow && !material.transparent;
      meshes.push(mesh);
    }
    this.#lots.clear();
    return meshes;
  }

  #colorOf(color: number): Color {
    let tone = this.#colors.get(color);
    if (!tone) {
      tone = new Color(color);
      this.#colors.set(color, tone);
    }
    return tone;
  }
}
