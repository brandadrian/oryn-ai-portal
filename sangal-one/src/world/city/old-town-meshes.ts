import type { Material, Object3D } from 'three';
import { drapeTriangles } from '../../domain/city/drape';
import { liftOntoGround, type GroundHeight } from '../building-kit/batch-meshes';
import type { CityBatch } from '../building-kit/city-batch';
import { createSurface } from '../rendering/materials';
import { addMesh, createCopies, createGeometry } from '../rendering/meshes';

/** Puts everything that was collected for the old town onto the ground. `flat` are streets, meadows and shadows. */
export function addOldTownMeshes(
  scene: Object3D,
  batch: CityBatch,
  groundAt: GroundHeight,
  flat: readonly Material[],
  onFlat: (material: Material, positions: readonly number[]) => void,
): void {
  for (const [body, copies] of batch.boxes) {
    for (const [matrix] of copies) liftOntoGround(matrix, groundAt);
    const mesh = createCopies(body, createSurface(null), copies);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  for (const [material, [positions, uvs]] of batch.faces) {
    const isFlat = flat.includes(material) || Boolean(material.userData.ground);
    const [position, uv] = material.userData.placed
      ? [positions, uvs]
      : drapeTriangles(positions, uvs, isFlat, groundAt);
    const geometry = createGeometry({ position, uv });
    geometry.computeVertexNormals();
    const mesh = addMesh(scene, geometry, material);
    if (isFlat) {
      mesh.castShadow = false;
      onFlat(material, position);
    }
    if (material.userData.isOverlay) mesh.castShadow = false;
  }
  // Everything is in the scene now, the lists would only take memory
  batch.boxes.clear();
  batch.faces.clear();
}
