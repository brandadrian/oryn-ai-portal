import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
  Mesh,
  type Material,
  type Matrix4,
  type Object3D,
} from 'three';
import type { Position } from '../../shared/geometry';

/** Adds a body that throws and receives shadows. */
export function addMesh<Shape extends BufferGeometry, Surface extends Material>(
  parent: Object3D,
  geometry: Shape,
  material: Surface,
  at: Readonly<Position> = [0, 0, 0],
): Mesh<Shape, Surface> {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  parent.add(mesh);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;

const ITEM_SIZES = { position: 3, normal: 3, color: 3, uv: 2 } as const;
type Lists = Partial<Record<keyof typeof ITEM_SIZES, number[]>>;

/** A body from flat lists of numbers. The attributes keep the order of the lists. */
export function createGeometry(lists: Lists): BufferGeometry {
  const geometry = new BufferGeometry();
  for (const [name, list] of Object.entries(lists))
    geometry.setAttribute(name, new Float32BufferAttribute(list, ITEM_SIZES[name as keyof Lists]));
  return geometry;
}

/** Place and colour of one copy of a body. The last value keeps it when a place clears its surroundings. */
export type Copy = [matrix: Matrix4, color: number, isKept?: boolean];

/** Draws many copies of one body in one go. */
export function createCopies(geometry: BufferGeometry, material: Material, copies: Copy[]): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, copies.length);
  const tone = new Color();
  for (const [index, [matrix, color]] of copies.entries()) {
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, tone.set(color));
  }
  return mesh;
}
