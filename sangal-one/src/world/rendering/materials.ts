import { DoubleSide, MeshStandardMaterial, type Texture } from 'three';

const WHITE = 0xffffff;

/** A surface that is lit from both sides, with a picture or in one colour. */
export const createSurface = (map: Texture | null, color = WHITE): MeshStandardMaterial =>
  new MeshStandardMaterial({ map, color, side: DoubleSide });

/** A surface whose corners already have their final height. Without this mark they are lifted onto the ground. */
export function createPlacedSurface(map: Texture | null, color = WHITE): MeshStandardMaterial {
  const material = createSurface(map, color);
  material.userData.placed = true;
  return material;
}
