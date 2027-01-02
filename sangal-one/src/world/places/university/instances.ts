import { Color, InstancedMesh, Object3D, type BufferGeometry, type Material } from 'three';

/** Place, turn (x, y, z in the order YXZ), size and colour of one copy */
export interface Instance {
  at: readonly [x: number, y: number, z: number];
  turn: readonly [x: number, y: number, z: number];
  size?: readonly [number, number, number];
  color?: number;
}

/** Draws all copies in one go */
export function addInstances(
  parent: Object3D,
  body: { geometry: BufferGeometry; material: Material },
  list: readonly Instance[],
  castsShadow = true,
): InstancedMesh {
  const mesh = new InstancedMesh(body.geometry, body.material, list.length);
  const pose = new Object3D();
  const tone = new Color();
  list.forEach(({ at, turn, size = [1, 1, 1], color = 0xffffff }, i) => {
    pose.position.set(...at);
    pose.rotation.set(...turn, 'YXZ');
    pose.scale.set(...size);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, tone.set(color));
  });
  mesh.computeBoundingSphere();
  mesh.castShadow = castsShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
