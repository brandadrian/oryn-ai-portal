import { Color, InstancedMesh, Object3D, Vector3, type BufferGeometry, type Material } from 'three';
import type { Rod } from './station-site';

/** All thin bars of a tile as one instanced mesh */
export function addRods(
  group: Object3D,
  rods: readonly Rod[],
  cube: BufferGeometry,
  material: Material,
): void {
  if (!rods.length) return;
  const mesh = new InstancedMesh(cube, material, rods.length);
  const pose = new Object3D();
  const color = new Color();
  const from = new Vector3();
  const to = new Vector3();
  const axis = new Vector3(1, 0, 0);
  rods.forEach(([start, end, thickness, tone], i) => {
    from.set(...start);
    to.set(...end);
    pose.position.copy(from).add(to).multiplyScalar(0.5);
    to.sub(from);
    const length = to.length();
    pose.quaternion.setFromUnitVectors(axis, to.normalize());
    pose.scale.set(length, thickness, thickness);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, color.set(tone));
  });
  mesh.computeBoundingSphere();
  group.add(mesh);
}
