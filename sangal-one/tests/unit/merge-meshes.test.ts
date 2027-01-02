import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { expect, it } from 'vitest';
import { mergeMeshes } from '../../src/world/rendering/merge-meshes';

it('joins the parts of one material and keeps their places', () => {
  const [red, grey] = [new MeshBasicMaterial(), new MeshBasicMaterial()];
  const thing = new Group();
  const door = new Group();
  door.add(new Mesh(new BoxGeometry(1, 1, 1), red));
  for (const [x, material] of [
    [-2, red],
    [0, grey],
    [2, red],
  ] as const) {
    const part = new Mesh(new BoxGeometry(1, 1, 1), material);
    part.position.x = x;
    thing.add(part);
  }
  thing.add(door);
  const before = new Box3().setFromObject(thing);

  mergeMeshes(thing);

  expect(thing.children.filter((child) => child instanceof Mesh)).toHaveLength(2);
  expect(door.children).toHaveLength(1);
  expect(new Box3().setFromObject(thing).equals(before)).toBe(true);
});
