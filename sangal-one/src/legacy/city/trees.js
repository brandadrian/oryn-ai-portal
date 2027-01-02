// SANGAL ONE · Round obstacles and leaves. The trees themselves: world/city/trees.ts
import { createLeafMaterial } from '../../world/city/tree-crown';
import { rand } from '../core/renderer.js';

export let leafMat;
export const collisions = [];
// Leaves nearer to the camera than this are left out
export const leafClear = { value: 0 };
export function setup() {
  leafMat = createLeafMaterial(rand, leafClear);
}
