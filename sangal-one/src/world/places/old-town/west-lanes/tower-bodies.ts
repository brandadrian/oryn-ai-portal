import { BufferGeometry, Color, Float32BufferAttribute, type Material, type Object3D } from 'three';
import type { Position } from '../../../../shared/geometry';
import { addMesh } from '../../../rendering/meshes';

/** All corner towers in one body with a colour per corner, so that they cost one draw call */
export class TowerBodies {
  readonly #positions: number[] = [];
  readonly #normals: number[] = [];
  readonly #colors: number[] = [];

  add(shape: BufferGeometry, [x, y, z]: Position, color: number): void {
    const flat = shape.index ? shape.toNonIndexed() : shape;
    const positions = flat.getAttribute('position');
    const normals = flat.getAttribute('normal');
    const tone = new Color(color);
    for (let index = 0; index < positions.count; index++) {
      this.#positions.push(positions.getX(index) + x, positions.getY(index) + y, positions.getZ(index) + z);
      this.#normals.push(normals.getX(index), normals.getY(index), normals.getZ(index));
      this.#colors.push(tone.r, tone.g, tone.b);
    }
  }

  addTo(parent: Object3D, material: Material): void {
    const geometry = new BufferGeometry();
    for (const [name, list] of [
      ['position', this.#positions],
      ['normal', this.#normals],
      ['color', this.#colors],
    ] as const)
      geometry.setAttribute(name, new Float32BufferAttribute(list, 3));
    const towers = addMesh(parent, geometry, material);
    towers.receiveShadow = true;
  }
}
