// Round obstacles and leaves. The trees themselves: world/city/trees.ts
import type { MeshLambertMaterial } from 'three';
import type { Trunk } from '../../../domain/city/tile';
import { createBark } from '../../../world/city/bark';
import { createLeafMaterial } from '../../../world/city/tree-crown';
import { parts } from '../parts';

export let leafMat: MeshLambertMaterial;
export let bark: MeshLambertMaterial;
export const collisions: Trunk[] = [];
/** Leaves nearer to the camera than this are left out */
export const leafClear = { value: 0 };

/** A second material with the same look, for the trees of the tiles */
export const createTileLeaves = (): MeshLambertMaterial =>
  createLeafMaterial(parts.renderer.rand, leafClear, leafMat.map);

export function setup(): void {
  leafMat = createLeafMaterial(parts.renderer.rand, leafClear);
  bark = createBark(leafClear);
}
