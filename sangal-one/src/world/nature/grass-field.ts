// Blades and flowers around the player (FR-106). Every tuft gets shorter with the distance, so that no edge shows
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import type { GrassLook } from '../../content/schemas/grass';
import { GRASS_CELL_M, GrassCells, type GrassCell } from '../../domain/nature/grass-cells';
import { createRandomFor, type Random } from '../../shared/random';

export interface GrassDetail {
  /** Metres from the player */
  reach: number;
  /** Tufts per square metre */
  density: number;
}

export interface GrassGround {
  /** Height of the ground, null where no grass grows */
  heightAt: (x: number, z: number) => number | null;
  lookAt: (x: number, z: number) => GrassLook;
}

const BLADES_IN_TUFT = 7;
const TUFT_M = { width: 0.3, bladeWidth: 0.045 };
/** Dark at the root, light at the tip */
const SHADE = { root: 0.72, tip: 1.22 };
const FLOWERS_PER_CELL = Math.ceil(GRASS_CELL_M ** 2 / 2);
/** Blades are at full height up to this share of the reach */
const FULL_SHARE = 0.45;
/** Squares planted in one picture, so that none takes long */
const CELLS_AT_ONCE = 2;

const pose = new Object3D();
const color = new Color();

/** Blades one unit high that lean in all directions */
function createTuft(random: Random): BufferGeometry {
  const lists = { position: [] as number[], normal: [] as number[], color: [] as number[] };
  for (let blade = 0; blade < BLADES_IN_TUFT; blade++) {
    const turn = random() * Math.PI * 2;
    const [x, z] = [(random() - 0.5) * TUFT_M.width, (random() - 0.5) * TUFT_M.width];
    const half = (TUFT_M.bladeWidth * (0.6 + random() * 0.6)) / 2;
    const [acrossX, acrossZ] = [Math.cos(turn) * half, Math.sin(turn) * half];
    const lean = 0.05 + random() * 0.1;
    const high = 0.55 + random() * 0.45;
    lists.position.push(x - acrossX, 0, z - acrossZ, x + acrossX, 0, z + acrossZ);
    lists.position.push(x - Math.sin(turn) * lean, high, z + Math.cos(turn) * lean);
    for (const shade of [SHADE.root, SHADE.root, SHADE.tip]) {
      // Lit like the ground below, otherwise every blade would flicker in another tone
      lists.normal.push(0, 1, 0);
      lists.color.push(shade, shade, shade);
    }
  }
  return toGeometry(lists);
}

/** A small star that looks upwards */
function createFlower(): BufferGeometry {
  const lists = { position: [] as number[], normal: [] as number[], color: [] as number[] };
  for (let petal = 0; petal < 5; petal++) {
    const turn = (petal / 5) * Math.PI * 2;
    const at = (angle: number, out: number) => [Math.cos(angle) * out, 1, Math.sin(angle) * out];
    lists.position.push(0, 0.96, 0, ...at(turn + 0.5, 0.022), ...at(turn - 0.5, 0.022));
    for (let corner = 0; corner < 3; corner++) {
      lists.normal.push(0, 1, 0);
      lists.color.push(1, 1, 1);
    }
  }
  return toGeometry(lists);
}

function toGeometry(lists: { position: number[]; normal: number[]; color: number[] }): BufferGeometry {
  const geometry = new BufferGeometry();
  for (const [name, list] of Object.entries(lists))
    geometry.setAttribute(name, new Float32BufferAttribute(list, 3));
  return geometry;
}

/** Wind at the tips, and the height by the distance to the camera */
function createBladeMaterial(wind: { value: number }, reach: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.95 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.uniforms.grassReach = { value: reach };
    shader.vertexShader =
      'uniform float wind;uniform float grassReach;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec3 root=instanceMatrix[3].xyz;
float tall=1.-smoothstep(grassReach*${FULL_SHARE},grassReach,distance(root.xz,cameraPosition.xz));
transformed.y*=tall;
transformed.x+=(sin(wind*1.7+root.x*.4+root.z*.3)+.5*sin(wind*3.9+root.x*1.7))*.05*position.y*position.y*tall;
if(tall<=.02)transformed=vec3(0.);`,
      );
    // Both sides of a blade are lit like the ground
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
    );
  };
  material.customProgramCacheKey = () => 'grass';
  return material;
}

/** Empties the places of a square that are not used */
function fillRest(mesh: InstancedMesh, from: number, to: number): void {
  (mesh.instanceMatrix.array as Float32Array).fill(0, from * 16, to * 16);
}

function markChanged(mesh: InstancedMesh, first: number, count: number): void {
  mesh.instanceMatrix.addUpdateRange(first * 16, count * 16);
  mesh.instanceMatrix.needsUpdate = true;
  if (!mesh.instanceColor) return;
  mesh.instanceColor.addUpdateRange(first * 3, count * 3);
  mesh.instanceColor.needsUpdate = true;
}

const pick = (colors: readonly string[], random: Random): string =>
  colors[Math.floor(random() * colors.length)] ?? '#ffffff';

export class GrassField {
  readonly group = new Group();
  readonly #cells: GrassCells;
  readonly #ground: GrassGround;
  readonly #tuftsPerCell: number;
  readonly #tufts: InstancedMesh;
  readonly #flowers: InstancedMesh;
  readonly #wind = { value: 0 };
  /** Tufts in each square. Without any nothing is drawn, also empty places would cost time */
  readonly #planted: Uint16Array;

  constructor({ reach, density }: GrassDetail, ground: GrassGround) {
    this.#ground = ground;
    this.#cells = new GrassCells(reach);
    this.#planted = new Uint16Array(this.#cells.slots);
    this.#tuftsPerCell = Math.round(density * GRASS_CELL_M ** 2);
    const material = createBladeMaterial(this.#wind, reach);
    const { slots } = this.#cells;
    this.#tufts = new InstancedMesh(createTuft(createRandomFor(106)), material, slots * this.#tuftsPerCell);
    this.#flowers = new InstancedMesh(createFlower(), material, slots * FLOWERS_PER_CELL);
    for (const mesh of [this.#tufts, this.#flowers]) {
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.setColorAt(0, color.set('#ffffff'));
      fillRest(mesh, 0, mesh.count);
      this.group.add(mesh);
    }
  }

  /** Plants the squares that came near. */
  update(x: number, z: number, seconds: number): void {
    this.#wind.value += seconds;
    const cells = this.#cells.next(x, z, CELLS_AT_ONCE);
    for (const cell of cells) this.#plant(cell);
    if (cells.length) this.group.visible = this.#planted.some((count) => count > 0);
  }

  /** The ground has changed, all squares are planted again. */
  replant(): void {
    this.#cells.clear();
  }

  #plant({ slot, column, row }: GrassCell): void {
    const random = createRandomFor(column * 7919 + row * 104729);
    const corner = { x: column * GRASS_CELL_M, z: row * GRASS_CELL_M };
    const first = slot * this.#tuftsPerCell;
    let next = first;
    for (let i = 0; i < this.#tuftsPerCell; i++) next += this.#plantTuft(next, corner, random) ? 1 : 0;
    this.#planted[slot] = next - first;
    fillRest(this.#tufts, next, first + this.#tuftsPerCell);
    markChanged(this.#tufts, first, this.#tuftsPerCell);

    const firstFlower = slot * FLOWERS_PER_CELL;
    let flower = firstFlower;
    for (let i = 0; i < FLOWERS_PER_CELL; i++) flower += this.#plantFlower(flower, corner, random) ? 1 : 0;
    fillRest(this.#flowers, flower, firstFlower + FLOWERS_PER_CELL);
    markChanged(this.#flowers, firstFlower, FLOWERS_PER_CELL);
  }

  #plantTuft(index: number, corner: { x: number; z: number }, random: Random): boolean {
    const [x, z] = [corner.x + random() * GRASS_CELL_M, corner.z + random() * GRASS_CELL_M];
    const [turn, size, light] = [random() * 7, random(), random()];
    const height = this.#ground.heightAt(x, z);
    if (height === null) return false;
    const look = this.#ground.lookAt(x, z);
    this.#put(this.#tufts, index, [x, height, z], [1, look.height * (0.6 + size * 0.7), turn]);
    color.set(pick(look.greens, random)).multiplyScalar(0.72 + light * 0.3);
    this.#tufts.setColorAt(index, color);
    return true;
  }

  #plantFlower(index: number, corner: { x: number; z: number }, random: Random): boolean {
    const [x, z] = [corner.x + random() * GRASS_CELL_M, corner.z + random() * GRASS_CELL_M];
    const look = this.#ground.lookAt(x, z);
    const share = (look.flowersPerSquareMetre * GRASS_CELL_M ** 2) / FLOWERS_PER_CELL;
    if (random() >= share || !look.flowers.length) return false;
    const height = this.#ground.heightAt(x, z);
    if (height === null) return false;
    this.#put(this.#flowers, index, [x, height, z], [1, look.height * 1.05, random() * 7]);
    this.#flowers.setColorAt(index, color.set(pick(look.flowers, random)));
    return true;
  }

  #put(
    mesh: InstancedMesh,
    index: number,
    at: readonly [number, number, number],
    [width, height, turn]: readonly [number, number, number],
  ): void {
    pose.position.set(...at);
    pose.rotation.set(0, turn, 0);
    pose.scale.set(width, height, width);
    pose.updateMatrix();
    mesh.setMatrixAt(index, pose.matrix);
  }
}
