import { Box3, Group, Mesh, MeshBasicMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { LineFrame, type Position } from '../../src/shared/geometry';
import { FaceBatch } from '../../src/world/building-kit/face-batch';
import {
  crossingFace,
  followingFace,
  frontFace,
  piecesOf,
  sideFace,
} from '../../src/world/building-kit/line-faces';
import { ShapeBuilder } from '../../src/world/building-kit/shape-builder';

const corners = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] as [Position, Position, Position, Position]; // prettier-ignore

function meshesOf(faces: FaceBatch): Mesh[] {
  const group = new Group();
  faces.addMeshesTo(group);
  return group.children.flatMap((child) => (child instanceof Mesh ? [child as Mesh] : []));
}

const countVertices = (faces: FaceBatch): (number | undefined)[] =>
  meshesOf(faces).map(({ geometry }) => geometry.attributes.position?.count);

describe('FaceBatch', () => {
  it('makes one mesh per material, in the order of their first face', () => {
    const [stone, glass] = [new MeshBasicMaterial(), new MeshBasicMaterial()];
    const faces = new FaceBatch();
    faces.add(stone, corners);
    faces.add(glass, corners);
    faces.add(stone, corners);
    expect(meshesOf(faces).map(({ material }) => material)).toEqual([stone, glass]);
    expect(countVertices(faces)).toEqual([12, 6]);
  });

  it('splits a face into two triangles that share a diagonal', () => {
    const faces = new FaceBatch();
    faces.add(new MeshBasicMaterial(), corners);
    const positions = meshesOf(faces)[0]?.geometry.attributes.position?.array ?? [];
    expect([...positions]).toEqual([0, 1, 2, 0, 2, 3].flatMap((index) => corners[index] ?? []));
  });

  it('gives every corner the colour of its face', () => {
    const faces = new FaceBatch();
    faces.add(new MeshBasicMaterial(), corners, 0xff0000);
    const colors = meshesOf(faces)[0]?.geometry.attributes.color?.array ?? [];
    expect([...colors]).toEqual(Array.from({ length: 6 }, () => [1, 0, 0]).flat());
  });
});

describe('ShapeBuilder', () => {
  it('closes a box on all six sides', () => {
    const faces = new FaceBatch();
    const shapes = new ShapeBuilder(faces, { plain: new MeshBasicMaterial(), soft: new MeshBasicMaterial() });
    shapes.box((across, up, along) => [across, up, along], [[5, 0, 0], [2, 3, 4], 0xffffff]);
    const [mesh] = meshesOf(faces);
    const bounds = new Box3().setFromObject(mesh ?? new Group());
    expect([bounds.min.toArray(), bounds.max.toArray()]).toEqual([[4, 0, -2], [6, 3, 2]]); // prettier-ignore
    expect(countVertices(faces)).toEqual([36]);
  });
});

describe('faces beside a line', () => {
  const east = LineFrame.between({ x: 0, z: 0 }, { x: 1, z: 0 });
  it('puts the corners in order around the face', () => {
    expect(crossingFace(east, [0, 4], [-1, 1], [0, 2])).toEqual([[0, 0, -1], [0, 0, 1], [4, 2, 1], [4, 2, -1]]); // prettier-ignore
    expect(followingFace(east, [0, 4], [-1, 1], [0, 2])).toEqual([[0, 0, -1], [4, 2, -1], [4, 2, 1], [0, 0, 1]]); // prettier-ignore
    expect(sideFace(east, [0, 4], 1, [0, 2], [3, 5])).toEqual([[0, 0, 1], [4, 2, 1], [4, 5, 1], [0, 3, 1]]); // prettier-ignore
    expect(frontFace(east, 4, [-1, 1], [0, 2])).toEqual([[4, 0, -1], [4, 0, 1], [4, 2, 1], [4, 2, -1]]); // prettier-ignore
  });

  it.each<[start: number, end: number, length: number, smallest: number, expected: number[][]]>([
    [0, 5, 2, 0, [[0, 2], [2, 4], [4, 5]]], // prettier-ignore
    [-1, 2, 3, 0, [[-1, 2]]],
    [0, 4.05, 2, 0.1, [[0, 2], [2, 4]]], // prettier-ignore
  ])('cuts %d to %d into pieces of %d', (start, end, length, smallest, expected) => {
    expect([...piecesOf(start, end, length, smallest)]).toEqual(expected);
  });
});
