import type { InstancedMesh, Object3D } from 'three';
import type { Point } from '../../../shared/geometry';
import { createCopies } from '../../rendering/meshes';
import { CELL_M, type CityBatch } from '../city-batch';
import { partOf, type PartCatalog } from '../part-catalog';

/** Distances in metres up to which parts are drawn */
export interface DetailRange {
  near: number;
  hood: number;
  far: number;
  part: number;
  small: number;
}

interface Cell extends Point {
  mesh: InstancedMesh;
  kind: string;
}

const NEAR_KINDS = ['frame', 'sash', 'shutter', 'flowerBox'];
const FAR_KINDS = ['frameFar', 'shutterFar'];
const HOOD_KINDS = ['hood', 'trim'];
const GLASS_KINDS = ['pane', 'curtain'];

/** Parts of the facades of the old town. Far away the small ones are hidden or replaced by simple forms. */
export class FacadeDetail {
  readonly #cells: Cell[] = [];
  readonly #range: DetailRange;
  /** Below 1 when the device is too slow */
  scale = 1;

  constructor(range: DetailRange) {
    this.#range = range;
  }

  addTo(parent: Object3D, batch: CityBatch, catalog: PartCatalog): void {
    for (const { kind, cell, copies } of batch.parts.values()) {
      const [body, material] = partOf(catalog, kind);
      const mesh = createCopies(body, material, copies);
      mesh.name = kind;
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = kind === 'part';
      mesh.receiveShadow = !GLASS_KINDS.includes(kind);
      parent.add(mesh);
      const [column = 0, row = 0] = cell.split(',').map(Number);
      this.#cells.push({ mesh, kind, x: (column + 0.5) * CELL_M, z: (row + 0.5) * CELL_M });
    }
    batch.parts.clear();
  }

  update({ x, z }: Point): void {
    for (const cell of this.#cells) {
      const distance = Math.hypot(
        Math.max(0, Math.abs(cell.x - x) - CELL_M / 2),
        Math.max(0, Math.abs(cell.z - z) - CELL_M / 2),
      );
      cell.mesh.visible = isShown(cell.kind, distance / this.scale, this.#range);
    }
  }
}

/** Is a part of this kind drawn at this distance? Panes always are, they make up the look of the city from afar. */
export function isShown(kind: string, distance: number, range: DetailRange): boolean {
  if (NEAR_KINDS.includes(kind)) return distance < range.near;
  if (FAR_KINDS.includes(kind)) return distance >= range.near && distance < range.far;
  if (HOOD_KINDS.includes(kind)) return distance < range.hood;
  if (kind === 'pane') return true;
  return distance < (kind === 'part' ? range.part : range.small);
}
