import { Group, type Material, type Matrix4, type Object3D } from 'three';
import { addMesh, createCopies, createGeometry } from '../rendering/meshes';
import type { CityBatch } from './city-batch';
import { partOf, type PartCatalog } from './part-catalog';

interface GroupOptions {
  parts: PartCatalog;
  /** For boxes, their colour comes from each copy */
  boxMaterial: Material;
  groundAt: GroundHeight;
}

/** Everything that was collected, as a group that never moves. */
export function addBatchTo(group: Group, batch: CityBatch, options: GroupOptions): void {
  const { parts, boxMaterial, groundAt } = options;
  for (const { kind, copies } of batch.parts.values()) {
    const [geometry, material] = partOf(parts, kind);
    const mesh = createCopies(geometry, material, copies);
    mesh.computeBoundingSphere();
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    mesh.castShadow = kind === 'part';
    group.add(mesh);
  }
  for (const [geometry, copies] of batch.boxes) {
    for (const [matrix] of copies) liftOntoGround(matrix, groundAt);
    const mesh = createCopies(geometry, boxMaterial, copies);
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  addFacesTo(group, batch);
}

export type GroundHeight = (x: number, z: number) => number;

/** Boxes are described with their height above the ground. */
export function liftOntoGround({ elements }: Matrix4, groundAt: GroundHeight): void {
  const [x = 0, y = 0, z = 0] = elements.slice(12, 15);
  elements[13] = y + groundAt(x, z);
}

function addFacesTo(parent: Object3D, batch: CityBatch): void {
  for (const [material, [position, uv]] of batch.faces) {
    const geometry = createGeometry({ position, uv });
    geometry.computeVertexNormals();
    const mesh = addMesh(parent, geometry, material);
    if (material.userData.isOverlay) mesh.castShadow = false;
  }
}
