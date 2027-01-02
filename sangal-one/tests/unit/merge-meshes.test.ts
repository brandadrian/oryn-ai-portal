import { Box3, BoxGeometry, Group, Matrix4, Mesh, MeshBasicMaterial } from 'three';
import { expect, it } from 'vitest';
import { joinCopies, mergeMeshes } from '../../src/world/rendering/merge-meshes';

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

it('joins copies of different bodies, each with its place and colour', () => {
  const [cube, plate] = [new BoxGeometry(1, 1, 1), new BoxGeometry(2, 0.5, 2).toNonIndexed()];
  const at = (x: number): Matrix4 => new Matrix4().makeTranslation(x, 0, 0);

  const joined = joinCopies([
    [cube, [[at(-3), 0xff0000]]],
    [plate, [[at(4), 0x0000ff]]],
  ]);

  joined.computeBoundingBox();
  expect(joined.boundingBox?.min.x).toBeCloseTo(-3.5);
  expect(joined.boundingBox?.max.x).toBeCloseTo(5);
  const colors = joined.getAttribute('color');
  expect([colors.getX(0), colors.getZ(0)]).toEqual([1, 0]);
  expect([colors.getX(colors.count - 1), colors.getZ(colors.count - 1)]).toEqual([0, 1]);
});
