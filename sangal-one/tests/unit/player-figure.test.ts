import { Group, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { describe, expect, test } from 'vitest';
import { PLAYER_LOOKS } from '../../src/world/people/player/looks';
import { PartCollector } from '../../src/world/people/player/part-collector';
import { createPlayerFigure } from '../../src/world/people/player/player-figure';
import { createFigureShapes, type Ring } from '../../src/world/people/player/shapes';

const plain = new MeshStandardMaterial({ name: 'plain' });
const shiny = new MeshStandardMaterial({ name: 'shiny' });
const edelweiss = new MeshStandardMaterial({ name: 'edelweiss' });
const shapes = createFigureShapes(false);

const meshesIn = (root: Object3D): Mesh[] => {
  const found: Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof Mesh) found.push(object as Mesh);
  });
  return found;
};

const highestCorner = ({ geometry }: Mesh): number => Math.max(...(geometry.index?.array ?? []));

describe('shapes', () => {
  const rings: Ring[] = [
    [0, 1, 1, 0.5],
    [2, 1, 1, 0.5],
  ];

  test('a body over rings is deeper at the front and closed on request', () => {
    const open = shapes.loft(rings, false);
    open.computeBoundingBox();
    expect(open.boundingBox?.max.z).toBeCloseTo(1);
    expect(open.boundingBox?.min.z).toBeCloseTo(-0.5);
    expect(open.index?.count).toBe(16 * 6);
    expect(shapes.loft(rings).index?.count).toBe(16 * 6 + 2 * 16 * 3);
  });

  test('the collector makes one mesh per material and keeps the place of the parts', () => {
    const parent = new Group();
    const parts = new PartCollector(plain);
    parts.add(shapes.cube, 0xff0000, [0, 5, 0], [2, 1, 1]).add(shapes.cube, 0, [0, 0, 0], undefined, {
      material: shiny,
    });
    parts.shifted(1, 0).add(shapes.cube, 0, [0, 5.5, 0]);
    parts.build(parent);
    const [first, second] = meshesIn(parent);
    expect([first?.material, second?.material]).toEqual([plain, shiny]);
    first?.geometry.computeBoundingBox();
    expect(first?.geometry.boundingBox?.max.toArray()).toEqual([1, 7, 0.5]);
    expect(first && highestCorner(first)).toBe(2 * shapes.cube.getAttribute('position').count - 1);
    expect(first?.userData.own).toBe(true);
    expect(first?.castShadow).toBe(false);
  });
});

describe('figures of the player', () => {
  const kit = { shapes, materials: { plain, shiny, edelweiss } };
  const widest = (id: 'saba' | 'ueli') => {
    const torso = createPlayerFigure(kit, id).parts[0] as Mesh;
    torso.geometry.computeBoundingBox();
    return torso.geometry.boundingBox?.max.z ?? 0;
  };

  test('both have the joints of the passers-by', () => {
    for (const id of ['saba', 'ueli'] as const) {
      const { limbs, head, parts } = createPlayerFigure(kit, id);
      expect(limbs.map(({ s: side }) => side)).toEqual([-1, 1]);
      expect(limbs.every(({ hip, knee, arm }) => knee.parent === hip && parts.includes(arm))).toBe(true);
      expect(parts).toContain(head);
      expect(limbs[1]?.arm.position.x).toBe(PLAYER_LOOKS[id].shoulderWidth);
    }
  });

  test('Saba has the bigger belly, only Ueli wears the edelweiss shirt', () => {
    expect(widest('saba')).toBeGreaterThan(widest('ueli'));
    const wears = (id: 'saba' | 'ueli') =>
      createPlayerFigure(kit, id)
        .parts.flatMap(meshesIn)
        .some(({ material }) => material === edelweiss);
    expect([wears('saba'), wears('ueli')]).toEqual([false, true]);
  });
});
