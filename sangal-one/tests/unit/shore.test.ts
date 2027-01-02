import { describe, expect, it } from 'vitest';
import dreiweieren from '../../src/content/2027/dreiweieren.json';
import { dreiweieren as schema } from '../../src/content/schemas/dreiweieren';
import { signedAreaOf, type Ring } from '../../src/domain/city/ring';
import { bendShore } from '../../src/domain/city/water';
import { createRandomFor } from '../../src/shared/random';
import { MeshLambertMaterial } from 'three';
import { createBark } from '../../src/world/city/bark';
import { createShorePlants, createShoreTrees, crownRadiusOf } from '../../src/world/nature/shore-trees';

const SQUARE: Ring = [
  [0, 0],
  [20, 0],
  [20, 20],
  [0, 20],
];
/** A bay two metres deep in the side at z = 20 */
const BAY: Ring = [
  [5, 20],
  [5, 22],
  [15, 22],
  [15, 20],
];
const areaOf = (ring: Ring): number => Math.abs(signedAreaOf(ring));

describe('bendShore', () => {
  it('adds the bay, whichever way both lines run', () => {
    for (const ring of [SQUARE, [...SQUARE].reverse()])
      for (const stretch of [BAY, [...BAY].reverse()]) {
        const bent = bendShore(ring, stretch);
        expect(areaOf(bent)).toBeCloseTo(420);
        expect(Math.sign(signedAreaOf(bent))).toBe(Math.sign(signedAreaOf(ring)));
      }
  });

  it('works across the corner where the outline starts', () => {
    const bent = bendShore(SQUARE, [
      [0, 4],
      [-2, -2],
      [4, 0],
    ]);
    expect(areaOf(bent)).toBeCloseTo(408);
  });

  it('leaves the outlines of other ponds as they are', () => {
    const far = BAY.map(([x, z]): [number, number] => [x + 100, z]);
    expect(bendShore(SQUARE, far)).toBe(SQUARE);
  });
});

describe('plants at the shore', () => {
  const content = schema.parse(dreiweieren);

  it('names only known kinds of trees', () => {
    for (const { trees, smallTree } of content.areas)
      for (const name of [...trees, smallTree, 'shrub']) expect(content.treeKinds).toHaveProperty(name);
  });

  it('draws all plants of a tile with at most three meshes', () => {
    const kinds = Object.values(content.treeKinds);
    const trees = kinds.map((kind, i) => ({ x: i * 9, z: 0, ground: 100, height: 20, radius: 5.5, kind }));
    const random = createRandomFor(1);
    const plants = createShorePlants(
      { leaves: new MeshLambertMaterial(), bark: createBark({ value: 1 }) },
      200,
      random,
    );
    const meshes = createShoreTrees(trees, plants, random);
    expect(meshes).toHaveLength(3);
    // The bush has no trunk
    expect(meshes.at(-1)?.count).toBe(trees.length - 1);
    expect(createShoreTrees([], plants, random)).toHaveLength(0);
    // The leaf material counts six corners for each card
    for (const crown of Object.values(plants.crowns))
      expect((crown.attributes.position?.count ?? 1) % 6).toBe(0);
  });

  it('gives a tall tree a broad crown', () => {
    const kind = content.treeKinds.beech;
    if (!kind) throw new Error('no beech');
    const tree = { x: 0, z: 0, ground: 0, radius: 5.5, kind };
    expect(crownRadiusOf({ ...tree, height: 26 })).toBeGreaterThan(9);
    expect(crownRadiusOf({ ...tree, height: 8 })).toBe(5.5);
  });
});
