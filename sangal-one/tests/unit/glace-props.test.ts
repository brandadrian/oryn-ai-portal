import type { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { createPartShapes, createPartsBuilder } from '../../src/world/people/figure-builder';
import { createHeldGoods } from '../../src/world/people/glace-props';

const { rod, round } = createPartShapes();
const kit = { parts: createPartsBuilder(rod), shapes: { rod, ball: round, cube: rod } };

describe('Glace in the hand', () => {
  it('is hidden until one is bought, also from the batch that draws the crowd', () => {
    const { group } = createHeldGoods(kit, [
      { kind: 'glace', color: '#f3e2a8' },
      { kind: 'glace', color: '#e8737f' },
    ]);
    expect(group.visible).toBe(false);
    const meshes: Object3D[] = [];
    group.traverse((part) => {
      if (part.type === 'Mesh') meshes.push(part);
    });
    expect(meshes.length).toBe(2);
    for (const mesh of meshes) expect(mesh.userData.own).toBe(true);
  });
});
