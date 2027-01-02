import { DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters, type Texture } from 'three';

/** Surface of a hand-built place: picture, colour per face, lit from both sides. */
export const createPlaceSurface = (
  map: Texture | null,
  options: MeshStandardMaterialParameters = {},
): MeshStandardMaterial =>
  new MeshStandardMaterial({ map, vertexColors: true, side: DoubleSide, roughness: 0.9, ...options });

const ORIGIN_X = -345;
const ORIGIN_Z = -415;
const TILE_M = 200;

/** Key of the district tile at this place */
export const tileKeyAt = (x: number, z: number): string =>
  `${Math.floor((x - ORIGIN_X) / TILE_M)},${Math.floor((z - ORIGIN_Z) / TILE_M)}`;
