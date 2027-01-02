// The towels of a pond in one draw call
import { BoxGeometry, Color, Euler, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';

const COLORS = [0xc8443a, 0x3a6fb5, 0xe0b43c, 0x3f9a6e, 0xd9d2c0, 0x8a4a9c, 0xe37a3a].map(
  (hex) => new Color(hex),
);
const shape = new BoxGeometry(0.86, 0.02, 1.85);
const cloth = new MeshStandardMaterial({ roughness: 1 });
const place = new Matrix4();
const turn = new Euler(0, 0, 0, 'YXZ');

export interface Towel {
  x: number;
  y: number;
  z: number;
  /** Direction of its long side */
  angle: number;
  /** Angle by which it falls in this direction */
  slope: number;
}

export function createTowels(towels: readonly Towel[]): InstancedMesh {
  const mesh = new InstancedMesh(shape, cloth, towels.length);
  mesh.receiveShadow = true;
  towels.forEach(({ x, y, z, angle, slope }, i) => {
    mesh.setMatrixAt(i, place.makeRotationFromEuler(turn.set(slope, angle, 0)).setPosition(x, y, z));
    const color = COLORS[i % COLORS.length];
    if (color) mesh.setColorAt(i, color);
  });
  mesh.computeBoundingSphere();
  return mesh;
}
