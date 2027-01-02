// Ponds and basins: a flat surface at the height of the shore, with waves, an edge and a reflection
import {
  BufferGeometry,
  Float32BufferAttribute,
  ShapeUtils,
  Vector2,
  type Camera,
  type IUniform,
  type Material,
  type Mesh,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import type { WatersContent } from '../../../content/schemas/waters';
import { boundsOf, signedAreaOf } from '../../../domain/city/ring';
import { heightInTile, type TileGrid } from '../../../domain/city/tile';
import { digWater, WaterLevels, type WaterArea } from '../../../domain/city/water';
import type { Random } from '../../../shared/random';
import type { Context } from '../../rendering/canvas-texture';
import { addMesh } from '../../rendering/meshes';
import type { TileView } from '../district/tile-view';
import { addMirroredTile, type MirrorDetail } from './mirrored-tile';
import { Reflection } from './reflection';
import { addShoreEdge, createShoreMaterials, type ShoreMaterials } from './shore-edge';
import { createWaterGate, createWaterMaterial } from './water-materials';

/** Smaller ponds do not reflect */
const MIRROR_FROM_M2 = 300;
const WITHOUT_SHORE_COLOR = '#55524a';

interface WaterOptions {
  scene: Object3D;
  sky: Mesh;
  camera: Camera;
  renderer: WebGLRenderer;
  grid: TileGrid;
  content: WatersContent;
  detail: () => MirrorDetail;
  random: Random;
}

/** Corners of the triangles of a surface, its front side looks up. */
function triangulateWater({ outer, holes, level }: WaterArea): number[] {
  const corners = [...outer, ...holes.flat()];
  const toVectors = (ring: WaterArea['outer']) => ring.map(([x, z]) => new Vector2(x, z));
  return ShapeUtils.triangulateShape(toVectors(outer), holes.map(toVectors)).flatMap((triangle) => {
    const [first = [0, 0], second = [0, 0], third = [0, 0]] = triangle.map((index) => corners[index]);
    const turn =
      (second[0] - first[0]) * (third[1] - first[1]) - (second[1] - first[1]) * (third[0] - first[0]);
    const order = turn > 0 ? [third, second, first] : [first, second, third];
    return order.flatMap(([x, z]) => [x, level, z]);
  });
}

function createSurfaceGeometry(areas: readonly WaterArea[]): BufferGeometry {
  const positions = areas.flatMap(triangulateWater);
  const normals = positions.map((_, index) => (index % 3 === 1 ? 1 : 0));
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('normal', new Float32BufferAttribute(normals, 3));
}

export class WaterView {
  readonly #options: WaterOptions;
  readonly #levels: WaterLevels;
  readonly #time: IUniform<number> = { value: 0 };
  readonly #surface: Material;
  readonly #gate = createWaterGate();
  readonly #reflection: Reflection;
  readonly #shores: ShoreMaterials;

  constructor(options: WaterOptions) {
    const { scene, sky, renderer, random } = options;
    this.#options = options;
    this.#levels = new WaterLevels(options.content.bentShores);
    this.#surface = createWaterMaterial(this.#time);
    renderer.localClippingEnabled = true;
    this.#reflection = new Reflection(scene, sky, this.#gate);
    this.#shores = createShoreMaterials(random);
  }

  /** Has to run before the ground of the tile is drawn. */
  prepare(tile: TileView): void {
    tile.water = this.#levels.findIn(tile, this.#options.grid);
    for (const area of tile.water) digWater(tile, this.#options.grid, area);
  }

  /** Leaves the painted ground out where there is water. */
  cutGround({ water, cx, cz }: TileView, context: Context): void {
    if (!water?.length) return;
    context.fillStyle = WITHOUT_SHORE_COLOR;
    for (const [x, z, radius] of this.#options.content.withoutShore) {
      context.beginPath();
      context.arc(x - cx, z - cz, radius, 0, 7);
      context.fill();
    }
    context.save();
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = '#000';
    context.beginPath();
    for (const { outer, holes } of water)
      for (const ring of [outer, ...holes]) {
        for (const [x, z] of ring) context.lineTo(x - cx, z - cz);
        context.closePath();
      }
    context.fill('evenodd');
    context.restore();
  }

  /** Has to run after everything else of the tile is drawn, because it is reflected. */
  addTo(tile: TileView): void {
    const { water } = tile;
    if (!water?.length) return;
    for (const { outer } of water) {
      const { minX, maxX, minZ, maxZ } = boundsOf(outer);
      tile.solids.push([minX, maxX, minZ, maxZ, Float32Array.from(outer.flat())]);
    }
    this.#addSurface(tile, water);
    tile.groundMat.alphaTest = 0.5;
    const { grid, content, detail } = this.#options;
    const heightAt = (x: number, z: number) => heightInTile(tile, grid, x, z);
    const edge = { materials: this.#shores, content, tileSize: grid.tile, heightAt };
    for (const area of water) addShoreEdge(tile, area, edge);
    for (const area of water)
      if (Math.abs(signedAreaOf(area.outer)) > MIRROR_FROM_M2)
        addMirroredTile(tile, area, this.#reflection, detail());
  }

  /** First sky and reflection, then the gate that only writes the depth, last the water. */
  #addSurface(tile: TileView, areas: readonly WaterArea[]): void {
    const geometry = createSurfaceGeometry(areas);
    for (const [material, renderOrder, isShared] of [
      [this.#surface, 4, false],
      [this.#gate, -2, true],
    ] as const) {
      const mesh = addMesh(tile.group, geometry, material);
      mesh.castShadow = mesh.receiveShadow = false;
      mesh.userData.water = true;
      mesh.userData.shared = isShared;
      mesh.renderOrder = renderOrder;
      mesh.onBeforeRender = () => {
        this.#update();
      };
    }
  }

  #update(): void {
    const { renderer, camera } = this.#options;
    if (this.#reflection.update(renderer, camera)) this.#time.value = performance.now() / 1000;
  }
}
