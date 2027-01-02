import {
  Color,
  CylinderGeometry,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  type BufferGeometry,
  type Material,
  type Matrix4,
} from 'three';
import { createRandomFor, type Random } from '../../shared/random';
import type { PlaceTools } from '../building-kit/place-tools';
import { createCrown } from './tree-crown';

export interface Tree {
  x: number;
  z: number;
  /** Height of the ground */
  ground: number;
  height: number;
  /** Radius of the crown */
  radius: number;
}

export const BARK_COLOR = 0x6b5a48;
/** Trees of the old town are drawn in cells of this size */
const CELL_M = 130;
/** Trunks have few triangles, so they are drawn in larger squares than the crowns */
const TRUNK_CELL_M = 400;
const TREE_SEED = 77;

const pose = new Object3D();

/** Free trunk below the crown, and half the height of the crown. */
function measureTree({ height }: Tree): { free: number; half: number } {
  const free = Math.min(3.4, height * 0.3);
  return { free, half: (height - free) / 2 };
}

/** Width of the trunk at its foot. */
export const trunkWidthOf = ({ height }: Pick<Tree, 'height'>): number => 0.16 + height * 0.017;

/** `share` makes the crown a little wider or flatter than it was measured. */
export function crownMatrix(
  tree: Tree,
  turn: number,
  share: readonly [width: number, height: number],
): Matrix4 {
  const { free, half } = measureTree(tree);
  pose.position.set(tree.x, tree.ground + free + half * 0.94, tree.z);
  pose.rotation.set(0, turn, 0);
  pose.scale.set(tree.radius * share[0], half * share[1], tree.radius * share[0]);
  pose.updateMatrix();
  return pose.matrix;
}

export function trunkMatrix(tree: Tree, turn: number): Matrix4 {
  const { free, half } = measureTree(tree);
  const width = trunkWidthOf(tree);
  pose.position.set(tree.x, tree.ground + (free + half * 0.7) / 2 - 0.2, tree.z);
  pose.rotation.set(0, turn, 0);
  pose.scale.set(width, free + half * 0.7 + 0.4, width);
  pose.updateMatrix();
  return pose.matrix;
}

/** Green of one tree. */
export const pickLeafColor = (color: Color, random: Random): Color =>
  color.setHSL(0.24 + random() * 0.05, 0.5 + random() * 0.16, 0.4 + random() * 0.12);

/** East, south, height and radius of the crown */
export type MeasuredTree = readonly [x: number, z: number, height: number, radius: number];
type TreeTools = Pick<PlaceTools, 'groundAt' | 'addObstacle'>;

/** All trees of the old town. */
export function plantOldTownTrees(
  scene: Object3D,
  trees: readonly MeasuredTree[],
  leaves: Material,
  tools: TreeTools,
): void {
  const random = createRandomFor(TREE_SEED);
  const cells = new Map<string, MeasuredTree[]>();
  for (const tree of trees) {
    const shape = Math.floor(random() * 2);
    const key = `${Math.floor(tree[0] / CELL_M)},${Math.floor(tree[1] / CELL_M)},${shape}`;
    const cell = cells.get(key);
    if (cell) cell.push(tree);
    else cells.set(key, [tree]);
  }
  const crowns = [createCrown(random), createCrown(random)];
  const trunk = new CylinderGeometry(0.5, 0.8, 1, 7);
  const bark = new MeshLambertMaterial({ color: BARK_COLOR });
  const trunks = new Map<string, Matrix4[]>();
  for (const [key, cell] of cells) {
    const crown = crowns[Number(key.at(-1))] ?? trunk;
    plantCrowns(scene, cell, { crown, leaves }, { ...tools, random, trunks });
  }
  for (const places of trunks.values()) addTrunks(scene, trunk, bark, places);
}

interface CrownBodies {
  crown: BufferGeometry;
  leaves: Material;
}

function plantCrowns(
  scene: Object3D,
  cell: readonly MeasuredTree[],
  { crown, leaves }: CrownBodies,
  { groundAt, addObstacle, random, trunks }: TreeTools & { random: Random; trunks: Map<string, Matrix4[]> },
): void {
  const crowns = new InstancedMesh(crown, leaves, cell.length);
  const color = new Color();
  for (const [index, [x, z, height, radius]] of cell.entries()) {
    const tree = { x, z, ground: groundAt(x, z), height, radius };
    const turn = random() * 7;
    crowns.setMatrixAt(index, crownMatrix(tree, turn, [1.02, 1]));
    crowns.setColorAt(index, pickLeafColor(color, random));
    const key = `${Math.floor(x / TRUNK_CELL_M)},${Math.floor(z / TRUNK_CELL_M)}`;
    const places = trunks.get(key) ?? [];
    places.push(trunkMatrix(tree, turn).clone());
    trunks.set(key, places);
    addObstacle({ x, z }, trunkWidthOf(tree) * 0.8);
  }
  crowns.castShadow = true;
  crowns.computeBoundingSphere();
  scene.add(crowns);
}

function addTrunks(scene: Object3D, trunk: BufferGeometry, bark: Material, places: readonly Matrix4[]): void {
  const trunks = new InstancedMesh(trunk, bark, places.length);
  places.forEach((place, index) => {
    trunks.setMatrixAt(index, place);
  });
  trunks.castShadow = trunks.receiveShadow = true;
  trunks.computeBoundingSphere();
  scene.add(trunks);
}
