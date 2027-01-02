// Plants and animals of an area (FR-104, FR-106, FR-110): reeds, lilies, ducks. For trees see shore-trees.ts
import {
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
} from 'three';
import type { Random } from '../../shared/random';

const pose = new Object3D();
const color = new Color();

function place(
  mesh: InstancedMesh,
  index: number,
  [x, y, z]: readonly number[],
  scale: readonly number[],
): void {
  pose.position.set(x ?? 0, y ?? 0, z ?? 0);
  pose.scale.set(scale[0] ?? 1, scale[1] ?? 1, scale[2] ?? 1);
  pose.updateMatrix();
  mesh.setMatrixAt(index, pose.matrix);
}

export interface Ground {
  x: number;
  y: number;
  z: number;
}

const REEDS_PER_SPOT = 46;
const REED_GREENS = ['#4f7a2c', '#5f8a35', '#7b9440', '#8f9a52'];

/** A bent leaf of reed, one metre high, in three pieces that get narrower */
function createReedLeaf(): BufferGeometry {
  const corners: number[] = [];
  const at = (share: number): [out: number, up: number, half: number] => [
    0.34 * share ** 2.2,
    share - 0.16 * share ** 3,
    0.021 * (1 - share ** 2),
  ];
  for (let piece = 0; piece < 3; piece++) {
    const [out, up, half] = at(piece / 3);
    const [nextOut, nextUp, nextHalf] = at((piece + 1) / 3);
    corners.push(out, up, -half, out, up, half, nextOut, nextUp, nextHalf);
    corners.push(out, up, -half, nextOut, nextUp, nextHalf, nextOut, nextUp, -nextHalf);
  }
  const leaf = new BufferGeometry();
  leaf.setAttribute('position', new Float32BufferAttribute(corners, 3));
  const up = corners.map((_, i) => (i % 3 === 1 ? 1 : 0));
  leaf.setAttribute('normal', new Float32BufferAttribute(up, 3));
  return leaf;
}

/** Clumps of reed and iris leaves at the edge of the water */
export function createReeds(spots: readonly Ground[], random: Random): InstancedMesh {
  const mesh = new InstancedMesh(
    createReedLeaf(),
    new MeshLambertMaterial({ side: DoubleSide }),
    spots.length * REEDS_PER_SPOT,
  );
  spots.forEach(({ x, y, z }, i) => {
    for (let leaf = 0; leaf < REEDS_PER_SPOT; leaf++) {
      const index = i * REEDS_PER_SPOT + leaf;
      const height = 0.7 + random() * 0.9;
      const [angle, out] = [random() * 7, Math.sqrt(random()) * 1.1];
      pose.rotation.set(0, random() * 7, 0);
      place(
        mesh,
        index,
        [x + Math.cos(angle) * out, y - 0.15, z + Math.sin(angle) * out],
        [height, height, 1.3],
      );
      mesh.setColorAt(index, color.set(REED_GREENS[index % REED_GREENS.length] ?? '#5f8a35'));
    }
  });
  pose.rotation.set(0, 0, 0);
  mesh.computeBoundingSphere();
  return mesh;
}

/** Round leaves of water lilies, each with its notch */
export function createLilies(spots: readonly Ground[], random: Random): InstancedMesh {
  const leaf = new CircleGeometry(1, 14, 0.2, Math.PI * 2 - 0.4).rotateX(-Math.PI / 2);
  const mesh = new InstancedMesh(leaf, new MeshLambertMaterial(), spots.length);
  spots.forEach(({ x, y, z }, index) => {
    const size = 0.1 + random() * 0.13;
    pose.rotation.set(0, random() * 7, 0);
    place(mesh, index, [x, y + 0.02 + random() * 0.01, z], [size, 1, size]);
    mesh.setColorAt(index, color.setHSL(0.24 + random() * 0.06, 0.45, 0.2 + random() * 0.12));
  });
  pose.rotation.set(0, 0, 0);
  mesh.computeBoundingSphere();
  return mesh;
}

/** A mallard: body, tail, head and beak, looking towards +z */
export function createDuck(): Group {
  const group = new Group();
  const ball = new SphereGeometry(0.5, 10, 8);
  const add = (tint: number, [x, y, z]: readonly number[], [wide, high, long]: readonly number[]): void => {
    const mesh = new Mesh(ball, new MeshLambertMaterial({ color: tint }));
    mesh.position.set(x ?? 0, y ?? 0, z ?? 0);
    mesh.scale.set(wide ?? 1, high ?? 1, long ?? 1);
    group.add(mesh);
    // The same part upside down below the surface. It is drawn before the water, as all reflections
    const mirrored = mesh.clone();
    mirrored.position.y *= -1;
    mirrored.renderOrder = -3;
    group.add(mirrored);
  };
  add(0x7d6a52, [0, 0.06, 0], [0.26, 0.2, 0.44]);
  add(0x4b3f33, [0, 0.11, -0.22], [0.1, 0.07, 0.14]);
  add(0x24533a, [0, 0.24, 0.17], [0.13, 0.13, 0.15]);
  add(0xe0a030, [0, 0.22, 0.27], [0.06, 0.035, 0.09]);
  return group;
}
