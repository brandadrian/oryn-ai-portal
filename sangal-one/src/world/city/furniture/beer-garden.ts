// Tables, chairs, sunshades and drinks of the restaurants outside (FR-128)
import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import type { CommonShapes } from '../../building-kit/common-shapes';
import { joinCopies } from '../../rendering/merge-meshes';
import type { Copy } from '../../rendering/meshes';

type Triple = readonly [x: number, y: number, z: number];

/** A place on the ground with a direction of view, 0 looks to +z */
export interface Spot {
  x: number;
  y: number;
  z: number;
  angle: number;
}

interface Seat {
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
/** Beer, white wine and spritz */
const DRINKS = [0xd98a1c, 0xe9dfa4, 0xe2552b] as const;

const UP = new Vector3(0, 1, 0);

const placed = ({ x, y, z, angle }: Spot, at: Triple = [0, 0, 0], size: Triple = [1, 1, 1]): Matrix4 => {
  const turn = new Quaternion().setFromAxisAngle(UP, angle);
  const place = new Vector3(...at).applyQuaternion(turn).add(new Vector3(x, y, z));
  return new Matrix4().compose(place, turn, new Vector3(...size));
};

/** Collects pieces by their body, each placed beside a spot */
class Pieces {
  readonly #copies = new Map<BufferGeometry, Copy[]>();

  add(body: BufferGeometry, seat: Seat, at: Triple, size: Triple, color: number): void {
    const copies = this.#copies.get(body) ?? [];
    copies.push([placed({ ...seat, y: 0 }, at, size), color]);
    this.#copies.set(body, copies);
  }

  join(): BufferGeometry {
    return joinCopies([...this.#copies]);
  }
}

const MIDDLE: Seat = { x: 0, z: 0, angle: 0 };

function addTable(pieces: Pieces, { cube }: CommonShapes): void {
  const { length, depth, height } = TABLE;
  const slats = 4;
  for (let slat = 0; slat < slats; slat++) {
    const away = ((slat + 0.5) / slats - 0.5) * depth;
    pieces.add(cube, MIDDLE, [0, height, away], [length, 0.03, depth / slats - 0.015], WOOD);
  }
  for (const side of [-1, 1]) {
    const aside = side * (length / 2 - 0.12);
    pieces.add(cube, MIDDLE, [aside, height / 2, 0], [0.035, height, 0.035], IRON);
    pieces.add(cube, MIDDLE, [aside, 0.02, 0], [0.045, 0.04, depth * 0.8], IRON);
  }
}

/** The guest looks to +z, so the back is behind at -z */
function addChair(pieces: Pieces, { cube }: CommonShapes, seat: Seat): void {
  pieces.add(cube, seat, [0, SEAT_HEIGHT, -0.02], [0.42, 0.03, 0.4], WOOD);
  for (const up of [0.66, 0.8]) pieces.add(cube, seat, [0, up, -0.24], [0.42, 0.08, 0.025], WOOD);
  for (const side of [-0.19, 0.19]) {
    pieces.add(cube, seat, [side, 0.43, -0.22], [0.025, 0.86, 0.025], IRON);
    pieces.add(cube, seat, [side, 0.22, 0.16], [0.025, 0.44, 0.025], IRON);
  }
}

function addSunshade(pieces: Pieces, shapes: CommonShapes, roof: BufferGeometry, color: number) {
  pieces.add(shapes.cylinder, MIDDLE, [0, 1.35, 0], [0.05, 2.7, 0.05], POLE);
  pieces.add(roof, MIDDLE, [0, 2.45, 0], [2.9, 0.5, 2.9], color);
  // The cloth hangs down a little at the edge
  pieces.add(shapes.cylinder, MIDDLE, [0, 2.17, 0], [2.9, 0.1, 2.9], color);
}

/** Everything at one table that looks to +z, as one body */
function createTableSet(
  shapes: CommonShapes,
  sunshade: BufferGeometry,
  seats: readonly Seat[],
  color: number,
): BufferGeometry {
  const pieces = new Pieces();
  addTable(pieces, shapes);
  addSunshade(pieces, shapes, sunshade, color);
  for (const seat of seats) addChair(pieces, shapes, seat);
  return pieces.join();
}

/** A full glass on the table in front of a guest. Its colour comes from the drink. */
function createDrink({ cylinder }: CommonShapes): BufferGeometry {
  const pieces = new Pieces();
  const foot = TABLE.height + 0.015;
  pieces.add(cylinder, MIDDLE, [0.1, foot + 0.07, REACH_M], [0.065, 0.14, 0.065], 0xd8d8d8);
  pieces.add(cylinder, MIDDLE, [0.1, foot + 0.147, REACH_M], [0.067, 0.014, 0.067], 0xffffff);
  return pieces.join();
}

function fill(mesh: InstancedMesh, spots: readonly Spot[]): void {
  for (const [i, spot] of spots.entries()) mesh.setMatrixAt(i, placed(spot));
  mesh.count = spots.length;
  mesh.visible = spots.length > 0;
  mesh.instanceMatrix.needsUpdate = true;
  // Otherwise it is hidden when the former places are out of the picture
  mesh.computeBoundingSphere();
}

/**
 * The tables of all gardens near the player. All tables together are one draw call and one for their shadow,
 * all drinks are one more.
 */
export class GardenFurniture {
  readonly group = new Group();
  readonly #tables: InstancedMesh;
  readonly #drinks: InstancedMesh;

  constructor(
    shapes: CommonShapes,
    sunshade: BufferGeometry,
    {
      seats,
      color,
      most,
    }: { seats: readonly Seat[]; color: number; most: { tables: number; drinks: number } },
  ) {
    const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    this.#tables = new InstancedMesh(createTableSet(shapes, sunshade, seats, color), paint, most.tables);
    this.#drinks = new InstancedMesh(createDrink(shapes), paint.clone(), most.drinks);
    this.#tables.castShadow = this.#tables.receiveShadow = true;
    this.group.add(this.#tables, this.#drinks);
    this.show([], []);
  }

  show(tables: readonly Spot[], drinks: readonly Spot[]): void {
    fill(this.#tables, tables);
    fill(this.#drinks, drinks);
    for (let i = 0; i < drinks.length; i++)
      this.#drinks.setColorAt(i, new Color(DRINKS[i % DRINKS.length] ?? DRINKS[0]));
    if (this.#drinks.instanceColor) this.#drinks.instanceColor.needsUpdate = true;
  }
}
