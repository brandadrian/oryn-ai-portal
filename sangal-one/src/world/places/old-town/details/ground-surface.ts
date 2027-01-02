import type { MeshStandardMaterial } from 'three';

/** Marks a surface that lies on the ground. A stronger `offset` draws it above the surfaces with a weaker one. */
export function layOnGround<Surface extends MeshStandardMaterial>(
  material: Surface,
  offset: number,
): Surface {
  material.userData = { ground: true };
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = offset;
  return material;
}
