import {
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  type Material,
  type Object3D,
} from 'three';
import { boundsOf, distanceToRing, isInRing } from '../../../domain/city/ring';
import type { WaterArea } from '../../../domain/city/water';
import type { TileTrees, TileView } from '../district/tile-view';
import { isMesh } from '../../rendering/meshes';
import { clipBelow, type Mirror, type Reflection } from './reflection';

export interface MirrorDetail {
  /** Trees up to this distance from the shore keep their leaves */
  leafReach: number;
  hasHouses: boolean;
}

const SHORE_ABOVE_M = 0.05;

const hasOneMaterial = (mesh: Mesh): mesh is Mesh<BufferGeometry, Material> => !Array.isArray(mesh.material);

/** The part of the ground that rises above the water. */
function selectShore(source: BufferGeometry, { outer, level }: WaterArea): BufferGeometry {
  const { position, normal, uv } = source.attributes;
  const geometry = new BufferGeometry();
  const corners = source.index?.array;
  if (!position || !normal || !uv || !corners) return geometry;
  const kept: number[] = [];
  for (let i = 0; i < corners.length; i += 3) {
    const triangle = [corners[i] ?? 0, corners[i + 1] ?? 0, corners[i + 2] ?? 0];
    if (Math.max(...triangle.map((corner) => position.getY(corner))) <= level + SHORE_ABOVE_M) continue;
    const middle = (valueOf: (corner: number) => number) =>
      triangle.reduce((sum, corner) => sum + valueOf(corner), 0) / 3;
    const isInside = isInRing(
      outer,
      middle((corner) => position.getX(corner)),
      middle((corner) => position.getZ(corner)),
    );
    if (!isInside) kept.push(...triangle);
  }
  geometry.setAttribute('position', position).setAttribute('normal', normal).setAttribute('uv', uv);
  geometry.setIndex(kept);
  return geometry;
}

/** A selection of copies with their own places and colours. */
function pickCopies(source: InstancedMesh, material: Material, picked: readonly number[]): InstancedMesh {
  const mesh = new InstancedMesh(source.geometry, material, picked.length);
  const matrix = new Matrix4();
  const color = new Color();
  for (const [index, from] of picked.entries()) {
    source.getMatrixAt(from, matrix);
    mesh.setMatrixAt(index, matrix);
    if (!source.instanceColor) continue;
    source.getColorAt(from, color);
    mesh.setColorAt(index, color);
  }
  return mesh;
}

/** Collects mirrored copies. All of them share their bodies with what they mirror. */
class MirroredCopies {
  readonly group = new Group();
  readonly #level: number;
  readonly #reflection: Reflection;

  constructor(level: number, reflection: Reflection) {
    this.#level = level;
    this.#reflection = reflection;
    this.group.position.y = 2 * level;
    this.group.scale.y = -1;
    this.group.visible = false;
    this.group.userData.mirror = true;
  }

  add(mesh: Mesh, isShared = true): void {
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.userData.shared = isShared;
    mesh.renderOrder = -3;
    this.group.add(mesh);
  }

  copy(source: Object3D): void {
    if (!isMesh(source) || !hasOneMaterial(source)) return;
    const material = this.#reflection.materialFor(source.material, this.#level);
    if (!(source instanceof InstancedMesh)) {
      this.add(new Mesh(source.geometry, material));
      return;
    }
    const copies = new InstancedMesh(source.geometry, material, 0);
    copies.instanceMatrix = source.instanceMatrix;
    copies.instanceColor = source.instanceColor;
    copies.count = source.count;
    this.add(copies);
  }

  /** At the shore with leaves, further away the simple ones. */
  copyTrees({ near, stem, far }: TileTrees, isNear: readonly boolean[]): void {
    const indexes = isNear.map((_, index) => index);
    const nearTrees = indexes.filter((index) => isNear[index]);
    const farTrees = indexes.filter((index) => !isNear[index]);
    for (const [mesh, picked] of [
      [near, nearTrees],
      [stem, nearTrees],
      [far, farTrees],
    ] as const)
      if (picked.length && hasOneMaterial(mesh))
        this.add(pickCopies(mesh, this.#reflection.materialFor(mesh.material, this.#level), picked));
  }
}

function addShore(copies: MirroredCopies, tile: TileView, area: WaterArea): void {
  const material = new MeshLambertMaterial({ map: tile.coarse, clippingPlanes: [clipBelow(area.level)] });
  tile.coarse.addEventListener('dispose', () => {
    material.dispose();
  });
  copies.add(new Mesh(selectShore(tile.floor.geometry, area), material), false);
}

/** Houses of the tile and everything that was built by hand in it. */
function addBuildings(copies: MirroredCopies, tile: TileView, hasHouses: boolean): void {
  for (const child of tile.group.children) {
    if (child === tile.floor || child instanceof InstancedMesh || child.userData.water) continue;
    if (child instanceof Group) {
      if (!child.userData.mirror) for (const part of child.children) copies.copy(part);
    } else if (hasHouses) copies.copy(child);
  }
}

export function addMirroredTile(
  tile: TileView,
  area: WaterArea,
  reflection: Reflection,
  detail: MirrorDetail,
): void {
  const copies = new MirroredCopies(area.level, reflection);
  addShore(copies, tile, area);
  addBuildings(copies, tile, detail.hasHouses);
  if (tile.leaves)
    copies.copyTrees(
      tile.leaves,
      tile.trees.map(
        ([x, z]) => distanceToRing(area.outer, tile.cx + x / 100, tile.cz + z / 100) < detail.leafReach,
      ),
    );
  tile.group.add(copies.group);
  const mirror: Mirror = { group: copies.group, bounds: boundsOf(area.outer), level: area.level };
  reflection.add(mirror);
  tile.coarse.addEventListener('dispose', () => {
    reflection.remove(mirror);
  });
}
