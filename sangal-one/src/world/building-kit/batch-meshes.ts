import { Group, type Material, type Matrix4, type Object3D } from 'three';
import { joinCopies } from '../rendering/merge-meshes';
import { addMesh, createCopies, createGeometry } from '../rendering/meshes';
import type { CityBatch } from './city-batch';
import { partOf, type PartCatalog } from './part-catalog';

interface GroupOptions {
  parts: PartCatalog;
  /** For boxes, their colour comes from each copy */
  boxMaterial: Material;
  /** The same look for joined boxes, every corner has its own colour */
  joinedMaterial: Material;
  groundAt: GroundHeight;
}

/** Up to this number of copies, a body is joined with the others instead of being drawn on its own */
const FEW_COPIES = 12;

function addBoxesTo(group: Group, { boxes }: CityBatch, options: GroupOptions): void {
  const { boxMaterial, joinedMaterial, groundAt } = options;
  for (const copies of boxes.values()) for (const [matrix] of copies) liftOntoGround(matrix, groundAt);
  const rare = [...boxes].filter(([, copies]) => copies.length <= FEW_COPIES);
  const common = [...boxes].filter(([, copies]) => copies.length > FEW_COPIES);
  if (rare.length) addMesh(group, joinCopies(rare), joinedMaterial);
  for (const [geometry, copies] of common) {
    const mesh = createCopies(geometry, boxMaterial, copies);
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
}

/** Everything that was collected, as a group that never moves. */
export function addBatchTo(group: Group, batch: CityBatch, options: GroupOptions): void {
  const { parts } = options;
  for (const { kind, copies } of batch.parts.values()) {
    const [geometry, material] = partOf(parts, kind);
    const mesh = createCopies(geometry, material, copies);
    mesh.computeBoundingSphere();
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    mesh.castShadow = kind === 'part';
    group.add(mesh);
  }
  addBoxesTo(group, batch, options);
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
    addMesh(parent, geometry, material);
  }
}
