import { Color, InstancedMesh, Matrix4, Object3D } from 'three';
import { isInOutline } from '../../../shared/geometry';
import { createRandomFor } from '../../../shared/random';
import type { LoungeSite } from './site';

const CROWN_PARTS = 15;
const SAME_TREE_M = 5;

interface Tree {
  x: number;
  z: number;
  height: number;
  raised: number;
}

/** Measured trees in the red floor are replaced by trees with a narrow crown */
function collectTrees({ place, tile }: LoungeSite): Tree[] {
  const trees: Tree[] = place.trees.map(({ at: [x, z], height, raised = 0 }) => ({ x, z, height, raised }));
  const red = [place.square, place.yard, place.garden].map((ring) => ring.flat());
  const nothing = new Matrix4().makeScale(0, 0, 0);
  tile.trees.forEach(([fromX = 0, fromZ = 0, height = 0], i) => {
    const [x, z] = [tile.cx + fromX / 100, tile.cz + fromZ / 100];
    if (!red.some((ring) => isInOutline(ring, x, z))) return;
    for (const leaves of Object.values(tile.leaves ?? {})) leaves.setMatrixAt(i, nothing);
    if (!trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < SAME_TREE_M))
      trees.push({ x, z, height: Math.min(9.5, Math.max(7, height / 100)), raised: 0 });
  });
  return trees;
}

function placeCrown(
  site: LoungeSite,
  [tree, index]: [Tree, number],
  [crowns, random]: [InstancedMesh, () => number],
): void {
  const { x, z, height, raised } = tree;
  const pose = new Object3D();
  const tone = new Color();
  const ground = site.tools.groundAt(x, z) + raised;
  const free = raised ? 0.9 : 2.3;
  for (let j = 0; j < CROWN_PARTS; j++) {
    const share = j / (CROWN_PARTS - 1);
    const width = ((raised ? 0.9 : 1.25) * (1 - share * 0.62) + 0.1) * (0.55 + random() * 0.35);
    const angle = j * 2.4 + random();
    pose.position.set(
      x + Math.cos(angle) * width * 0.95,
      ground + free + (height - free - 0.5) * share + 0.3,
      z + Math.sin(angle) * width * 0.95,
    );
    pose.rotation.set(0, random() * 7, 0);
    pose.scale.set(width, 0.6 - 0.2 * share, width);
    pose.updateMatrix();
    crowns.setMatrixAt(index * CROWN_PARTS + j, pose.matrix);
    tone.setHSL(0.25 + random() * 0.03, 0.38 + random() * 0.1, 0.26 + random() * 0.1);
    crowns.setColorAt(index * CROWN_PARTS + j, tone);
  }
}

const TREE_RING = [
  [0.98, 0],
  [0.94, 0.1],
  [0.78, 0.1],
  [0.74, 0.01],
] as const;

/** Trees with a narrow crown, a red ring around those on the ground */
export function drawTrees(site: LoungeSite): void {
  const { surroundings, group } = site;
  const trees = collectTrees(site);
  const random = createRandomFor(2005);
  const pose = new Object3D();
  const crowns = new InstancedMesh(surroundings.crown, surroundings.leaves, trees.length * CROWN_PARTS);
  const stems = new InstancedMesh(surroundings.stem, surroundings.bark, trees.length);
  trees.forEach((tree, index) => {
    placeCrown(site, [tree, index], [crowns, random]);
    const { x, z, height, raised } = tree;
    pose.position.set(x, site.tools.groundAt(x, z) + raised + height * 0.45, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(0.24, height * 0.9, 0.24);
    pose.updateMatrix();
    stems.setMatrixAt(index, pose.matrix);
    if (raised) return;
    site.addObstacle(x, z, 0.22);
    site.mesh.add(
      TREE_RING.map(([radius, up]) =>
        Array.from({ length: 20 }, (_, i): [number, number, number] => [
          x + radius * Math.cos((i * Math.PI) / 10),
          site.tools.groundAt(x, z) + 0.02 + up,
          z + radius * Math.sin((i * Math.PI) / 10),
        ]),
      ),
      true,
    );
  });
  for (const mesh of [crowns, stems]) {
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    group.add(mesh);
  }
}
