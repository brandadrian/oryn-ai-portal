// Trees and thickets at the shore (FR-110). One mesh for each form of crown and one for all trunks of a tile
import { Color, CylinderGeometry, InstancedMesh, Object3D, type BufferGeometry, type Material } from 'three';
import type { TreeKind } from '../../content/schemas/dreiweieren';
import type { Random } from '../../shared/random';
import { trunkWidthOf, type Tree } from '../city/trees';
import { createFullCrown, createHangingCrown } from './shore-crown';

export interface ShoreTree extends Tree {
  kind: TreeKind;
}

export interface ShorePlants {
  crowns: Record<TreeKind['form'], BufferGeometry>;
  trunk: BufferGeometry;
  bark: Material;
  leaves: Material;
}

/** Old trees have thicker trunks than those of the streets */
const OLD_TRUNK = 1.6;

const pose = new Object3D();
const color = new Color();

/** The bodies are shared by all ponds. `density` is about the number of cards with leaves of one tree */
export const createShorePlants = (
  { leaves, bark }: Pick<ShorePlants, 'leaves' | 'bark'>,
  density: number,
  random: Random,
): ShorePlants => ({
  crowns: { round: createFullCrown(random, density), hanging: createHangingCrown(random, density * 1.3) },
  trunk: new CylinderGeometry(0.42, 0.85, 1, 8),
  bark,
  leaves,
});

/** Radius of the crown. A wide crown stays as wide as it was measured */
export const crownRadiusOf = ({ height, radius, kind }: ShoreTree): number =>
  Math.max(radius, height * kind.spread);

function placeCrown(mesh: InstancedMesh, index: number, tree: ShoreTree, random: Random): void {
  const { x, z, ground, height, kind } = tree;
  const half = (height * kind.height - kind.clear) / 2;
  const radius = crownRadiusOf(tree);
  pose.position.set(x, ground + kind.clear + half, z);
  pose.rotation.set(0, random() * 7, 0);
  pose.scale.set(radius * (0.92 + random() * 0.16), half, radius * (0.92 + random() * 0.16));
  pose.updateMatrix();
  mesh.setMatrixAt(index, pose.matrix);
  mesh.setColorAt(index, color.set(kind.leaf).offsetHSL((random() - 0.5) * 0.02, 0, (random() - 0.5) * 0.09));
}

function placeTrunk(mesh: InstancedMesh, index: number, tree: ShoreTree): void {
  const { x, z, ground, height, kind } = tree;
  const length = height * kind.height * 0.6;
  const width = trunkWidthOf(tree) * OLD_TRUNK;
  pose.position.set(x, ground + length / 2 - 0.3, z);
  pose.rotation.set(0, 0, 0);
  pose.scale.set(width, length, width);
  pose.updateMatrix();
  mesh.setMatrixAt(index, pose.matrix);
  mesh.setColorAt(index, color.set(kind.trunk));
}

/** Loose meshes, so that the water mirrors them like everything built by hand */
export function createShoreTrees(
  trees: readonly ShoreTree[],
  { crowns, trunk, bark, leaves }: ShorePlants,
  random: Random,
): InstancedMesh[] {
  const meshes = (['round', 'hanging'] as const).flatMap((form) => {
    const own = trees.filter(({ kind }) => kind.form === form);
    if (!own.length) return [];
    const mesh = new InstancedMesh(crowns[form], leaves, own.length);
    own.forEach((tree, index) => {
      placeCrown(mesh, index, tree, random);
    });
    return [mesh];
  });
  // Bushes grow from the ground and have no trunk
  const withTrunk = trees.filter(({ kind }) => kind.clear > 0);
  if (withTrunk.length) {
    const stems = new InstancedMesh(trunk, bark, withTrunk.length);
    withTrunk.forEach((tree, index) => {
      placeTrunk(stems, index, tree);
    });
    meshes.push(stems);
  }
  for (const mesh of meshes) {
    mesh.castShadow = true;
    // The bodies belong to all ponds and stay when a tile is dropped
    mesh.userData.shared = true;
    mesh.computeBoundingSphere();
  }
  return meshes;
}
