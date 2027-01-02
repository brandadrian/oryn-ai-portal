// Round obstacles and leaves. The trees themselves: world/city/trees.ts
import type { MeshLambertMaterial } from 'three';
import type { Trunk } from '../../../domain/city/tile';
import { createLeaves } from '../../../world/city/leaves';
import { parts } from '../parts';

/** Random numbers that an earlier picture of the leaves took. Everything that is drawn later depends on them */
const FORMER_NUMBERS = 4 * 85 * 4;

export let leafMat: MeshLambertMaterial;
export const collisions: Trunk[] = [];
/** Leaves nearer to the camera than this are left out */
export const leafClear = { value: 0 };
/** Seconds of wind, the same for leaves and grass */
export const wind = { value: 0 };

const windOfLevel = (): typeof wind | null => (parts.levels.DETAIL.hasWind ? wind : null);

/** A second material with the same look, for the trees of the tiles */
export const createTileLeaves = (): MeshLambertMaterial =>
  createLeaves(leafClear, windOfLevel(), leafMat.map ?? undefined);

export function setup(): void {
  for (let i = 0; i < FORMER_NUMBERS; i++) parts.renderer.rand();
  leafMat = createLeaves(leafClear, windOfLevel());
}
