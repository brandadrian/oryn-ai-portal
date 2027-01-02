// Tables, chairs, sunshades and drinks of a restaurant outside (FR-128)
import { Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from 'three';
import type { CommonShapes } from '../../building-kit/common-shapes';
import { joinCopies } from '../../rendering/merge-meshes';
import type { Copy } from '../../rendering/meshes';

type Triple = readonly [x: number, y: number, z: number];

export interface TableSet {
  x: number;
  /** Height of the ground */
  y: number;
  z: number;
  angle: number;
  seats: readonly Spot[];
  /** Who has a glass on the table in front of them */
  drinkers: readonly Spot[];
}

interface Spot {
  x: number;
  z: number;
  angle: number;
}

const WOOD = 0xa9713f;
const IRON = 0x2f3a36;
const POLE = 0x8a6a45;
const TABLE = { length: 1.2, depth: 0.7, height: 0.74 } as const;
const SEAT_HEIGHT = 0.45;
/** From the eyes of a guest to the glass on the table */
const REACH_M = 0.46;
/** Beer, white wine and spritz with the colour of their upper edge */
const DRINKS = [
  [0xd98a1c, 0xf7efdc],
  [0xe9dfa4, 0xf3eed2],
  [0xe2552b, 0xe9774a],
] as const;

const UP = new Vector3(0, 1, 0);

/** Collects pieces by their body, each placed beside a spot on the ground */
class Pieces {
  readonly #copies = new Map<BufferGeometry, Copy[]>();

  add(body: BufferGeometry, spot: Spot & { y: number }, at: Triple, size: Triple, color: number): void {
    const turn = new Quaternion().setFromAxisAngle(UP, spot.angle);
    const place = new Vector3(...at).applyQuaternion(turn).add(new Vector3(spot.x, spot.y, spot.z));
    const copies = this.#copies.get(body) ?? [];
    copies.push([new Matrix4().compose(place, turn, new Vector3(...size)), color]);
    this.#copies.set(body, copies);
  }

  join(): BufferGeometry {
    return joinCopies([...this.#copies]);
  }
}

function addTable(pieces: Pieces, { cube }: CommonShapes, table: TableSet): void {
  const { length, depth, height } = TABLE;
  const slats = 4;
  for (let slat = 0; slat < slats; slat++) {
    const away = ((slat + 0.5) / slats - 0.5) * depth;
    pieces.add(cube, table, [0, height, away], [length, 0.03, depth / slats - 0.015], WOOD);
  }
  for (const side of [-1, 1]) {
    const aside = side * (length / 2 - 0.12);
    pieces.add(cube, table, [aside, height / 2, 0], [0.035, height, 0.035], IRON);
    pieces.add(cube, table, [aside, 0.02, 0], [0.045, 0.04, depth * 0.8], IRON);
  }
}

/** The guest looks to +z, so the back is behind at -z */
function addChair(pieces: Pieces, { cube }: CommonShapes, seat: Spot & { y: number }): void {
  pieces.add(cube, seat, [0, SEAT_HEIGHT, -0.02], [0.42, 0.03, 0.4], WOOD);
  for (const up of [0.66, 0.8]) pieces.add(cube, seat, [0, up, -0.24], [0.42, 0.08, 0.025], WOOD);
  for (const side of [-0.19, 0.19]) {
    pieces.add(cube, seat, [side, 0.43, -0.22], [0.025, 0.86, 0.025], IRON);
    pieces.add(cube, seat, [side, 0.22, 0.16], [0.025, 0.44, 0.025], IRON);
  }
}

function addSunshade(
  pieces: Pieces,
  shapes: CommonShapes,
  roof: BufferGeometry,
  set: TableSet,
  color: number,
) {
  pieces.add(shapes.cylinder, set, [0, 1.35, 0], [0.05, 2.7, 0.05], POLE);
  pieces.add(roof, set, [0, 2.45, 0], [2.9, 0.5, 2.9], color);
  // The cloth hangs down a little at the edge
  pieces.add(shapes.cylinder, set, [0, 2.17, 0], [2.9, 0.1, 2.9], color);
}

function addDrink(pieces: Pieces, { cylinder }: CommonShapes, guest: Spot & { y: number }, number: number) {
  const [color, top] = DRINKS[number % DRINKS.length] ?? DRINKS[0];
  const foot = TABLE.height + 0.015;
  pieces.add(cylinder, guest, [0.1, foot + 0.07, REACH_M], [0.065, 0.14, 0.065], color);
  pieces.add(cylinder, guest, [0.1, foot + 0.147, REACH_M], [0.067, 0.014, 0.067], top);
}

const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });

/** All tables of one garden as one mesh, so that a garden costs one draw call and one for its shadow. */
export function createBeerGarden(
  shapes: CommonShapes,
  sunshade: BufferGeometry,
  tables: readonly TableSet[],
  color: number,
): Mesh {
  const pieces = new Pieces();
  let drinks = 0;
  for (const table of tables) {
    addTable(pieces, shapes, table);
    addSunshade(pieces, shapes, sunshade, table, color);
    for (const seat of table.seats) addChair(pieces, shapes, { ...seat, y: table.y });
    for (const guest of table.drinkers) addDrink(pieces, shapes, { ...guest, y: table.y }, drinks++);
  }
  const garden = new Mesh(pieces.join(), paint);
  garden.castShadow = garden.receiveShadow = true;
  return garden;
}
