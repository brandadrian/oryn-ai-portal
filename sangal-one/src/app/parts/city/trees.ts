// Round obstacles and leaves. The trees themselves: world/city/trees.ts
import type { MeshLambertMaterial } from 'three';
import type { Trunk } from '../../../domain/city/tile';
import { createFineLeaves } from '../../../world/city/fine-leaves';
import { createLeafMaterial } from '../../../world/city/tree-crown';
import { parts } from '../parts';

export let leafMat: MeshLambertMaterial;
export const collisions: Trunk[] = [];
/** Leaves nearer to the camera than this are left out */
export const leafClear = { value: 0 };
/** Seconds of wind, the same for leaves and grass */
export const wind = { value: 0 };
/** Sample on the Marktplatz (FR-104, point 8), later for all trees */
export let fineLeaves: MeshLambertMaterial;

/** A second material with the same look, for the trees of the tiles */
export const createTileLeaves = (): MeshLambertMaterial =>
  createLeafMaterial(parts.renderer.rand, leafClear, leafMat.map);

export function setup(): void {
  leafMat = createLeafMaterial(parts.renderer.rand, leafClear);
  fineLeaves = createFineLeaves(leafClear, parts.levels.DETAIL.hasWind ? wind : null);
}
