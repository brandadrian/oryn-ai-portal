import { Color, InstancedMesh, type Material } from 'three';
import { heightInTile, type TileGrid } from '../../../domain/city/tile';
import { createRandomFor } from '../../../shared/random';
import { crownMatrix, pickLeafColor, trunkMatrix } from '../trees';
import type { TreeBodies } from './district-materials';
import type { TileView } from './tile-view';

/** Plants the trees of a tile, at first as they look from far away. */
export function plantTileTrees(
  tile: TileView,
  grid: TileGrid,
  { farCrown, farLeaves, nearCrown, trunk, bark }: TreeBodies,
  leaves: Material,
): void {
  const { trees, cx, cz } = tile;
  if (!trees.length) return;
  const far = new InstancedMesh(farCrown, farLeaves, trees.length);
  const near = new InstancedMesh(nearCrown, leaves, trees.length);
  const stem = new InstancedMesh(trunk, bark, trees.length);
  const random = createRandomFor(tile.i * 977 + tile.j * 31 + 5000);
  const color = new Color();
  for (const [index, [eastCm, southCm, heightCm, radiusCm]] of trees.entries()) {
    const [x, z] = [cx + eastCm / 100, cz + southCm / 100];
    const ground = heightInTile(tile, grid, x, z);
    const tree = { x, z, ground, height: heightCm / 100, radius: radiusCm / 100 };
    const turn = random() * 7;
    near.setMatrixAt(index, crownMatrix(tree, turn, [1.02, 1]));
    far.setMatrixAt(index, crownMatrix(tree, turn, [0.9, 0.92]));
    near.setColorAt(index, pickLeafColor(color, random));
    far.setColorAt(index, color.setHSL(0.24 + random() * 0.05, 0.42, 0.24 + random() * 0.07));
    stem.setMatrixAt(index, trunkMatrix(tree, turn));
  }
  for (const mesh of [far, near, stem]) {
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh !== far;
    mesh.receiveShadow = mesh === stem;
    tile.group.add(mesh);
  }
  tile.leaves = { far, near, stem };
  near.visible = stem.visible = false;
}
