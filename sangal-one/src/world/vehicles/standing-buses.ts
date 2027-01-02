// Articulated buses that wait at a stop (FR-087): the models of the driving buses with closed doors.
// Nothing on them moves, so every bus is an instance of a few merged meshes
import {
  Euler,
  InstancedMesh,
  LOD,
  Matrix4,
  Mesh,
  Object3D,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { deinterleaveGeometry, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Position } from '../../shared/geometry';
import { createFold, createFoldMaterial, FOLD_HEIGHT, FOLDS, sizeFold } from './bus-bellows';
import { createBusCards } from './bus-cards';
import { materialsOf, picture } from './bus-model';

export interface StandingBusSpot {
  at: Position;
  turn: number;
  pitch: number;
  /** Carries the picture with the display, the names and the plates */
  sign: Material;
}
export interface StandingBusDetail {
  /** Passengers and handrails are shown */
  hasExtras: boolean;
  /** Up to this distance from a bus the full form is shown */
  near: number;
}
export interface BusParts {
  front: Object3D;
  tail: Object3D;
}

/** Half lengths of the parts and their middles, measured from the middle of the bus */
const HALF = { front: 4.95, tail: 3.75 };
const MIDDLE = { front: -4.4, tail: 5.6 };
const PARTS = ['front', 'tail'] as const;
const BELLOWS = { from: MIDDLE.front + HALF.front, length: 1.3 };

const SURFACES = ['lacquer', 'glass', 'lamp'] as const;
type Surface = (typeof SURFACES)[number];
type Form = 'near' | 'far';

const surfaceOf = (name: string): Surface =>
  name.startsWith('glass') ? 'glass' : name.startsWith('lamp') ? 'lamp' : 'lacquer';

interface Shape {
  geometry: BufferGeometry;
  material: Material;
  surface: Surface;
}

/** A place in the bus where somebody sits, seen from its middle */
interface Seat {
  name: string;
  matrix: Matrix4;
}
const SEAT = /^(seat-\d+|driver)$/;

/** Call after the forms are merged, the part then stands in its place */
function seatsOf(model: Object3D, hasExtras: boolean): Seat[] {
  const seats: Seat[] = [];
  model.traverse(({ name, matrixWorld }) => {
    if (SEAT.test(name) && (hasExtras || name === 'driver'))
      seats.push({ name, matrix: matrixWorld.clone() });
  });
  return seats;
}

/** One mesh for each surface of a form, moved to its place in the bus */
function mergeForm(
  model: Object3D,
  form: Form,
  { z, hasExtras }: { z: number; hasExtras: boolean },
): Shape[] {
  const materials = materialsOf(picture(model));
  const root = model.getObjectByName(form);
  if (!root) throw new Error(`The bus model has no form ${form}`);
  model.position.set(0, 0, z);
  model.updateMatrixWorld(true);
  const pieces: Record<Surface, BufferGeometry[]> = { lacquer: [], glass: [], lamp: [] };
  const collect = (object: Object3D): void => {
    if (!(object instanceof Mesh) || (object.name === 'extras' && !hasExtras)) return;
    const geometry = (object.geometry as BufferGeometry).clone();
    // Packed normals have a filling byte, and such attributes cannot be merged
    deinterleaveGeometry(geometry);
    geometry.applyMatrix4(object.matrixWorld);
    pieces[surfaceOf(object.name)].push(geometry);
  };
  root.traverse(collect);
  // The current collectors belong to both forms, only the front part has them
  model.getObjectByName('poles')?.traverse(collect);
  return SURFACES.filter((surface) => pieces[surface].length).map((surface) => ({
    geometry: mergeGeometries(pieces[surface]),
    material: materials[surface],
    surface,
  }));
}

/** The signs of both parts in one mesh */
function mergeCards(): BufferGeometry {
  const cards = PARTS.map((name, part) =>
    createBusCards({ kind: 'gelenk', hl: HALF[name], tails: [name] }, part, true).translate(
      0,
      0,
      MIDDLE[name],
    ),
  );
  return mergeGeometries(cards);
}

const placeOf = ({ at, turn, pitch }: StandingBusSpot): Matrix4 =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(pitch, turn, 0, 'YXZ')),
    new Vector3(1, 1, 1),
  );

/** The bellows are straight, as the buses stand in a line */
function foldMatrices(places: readonly Matrix4[]): Matrix4[] {
  const size = new Vector3();
  return places.flatMap((place) =>
    Array.from({ length: FOLDS }, (_, i) => {
      const z = BELLOWS.from + ((i + 0.5) / FOLDS) * BELLOWS.length;
      const fold = new Matrix4().compose(new Vector3(0, FOLD_HEIGHT, z), new Quaternion(), sizeFold(size, i));
      return fold.premultiply(place);
    }),
  );
}

/** Draws standing buses from the shapes of the models; the shapes are merged once and kept */
export class StandingBuses {
  readonly #near: Shape[];
  readonly #far: Shape[];
  readonly #cards = mergeCards();
  readonly #bellows = { geometry: createFold(), material: createFoldMaterial() };
  readonly #seats: Seat[];
  readonly #reach: number;

  constructor(parts: BusParts, { hasExtras, near }: StandingBusDetail) {
    const shapesOf = (form: Form): Shape[] =>
      PARTS.flatMap((name) => mergeForm(parts[name], form, { z: MIDDLE[name], hasExtras }));
    this.#near = shapesOf('near');
    this.#far = shapesOf('far');
    this.#seats = PARTS.flatMap((name) => seatsOf(parts[name], hasExtras));
    this.#reach = near;
  }

  /** All buses of one place. They change to the simple form together */
  create(spots: readonly StandingBusSpot[]): LOD {
    const centre = spots
      .reduce((sum, { at }) => sum.add(new Vector3(...at)), new Vector3())
      .divideScalar(Math.max(1, spots.length));
    const spread = Math.max(0, ...spots.map(({ at }) => centre.distanceTo(new Vector3(...at))));
    const places = spots.map((spot) =>
      placeOf(spot).premultiply(new Matrix4().setPosition(centre.clone().negate())),
    );
    const lod = new LOD();
    lod.position.copy(centre);
    const full = this.#createForm(this.#near, spots, places);
    full.add(...this.#createSeats(places));
    lod.addLevel(full, 0);
    lod.addLevel(this.#createForm(this.#far, spots, places), this.#reach + spread);
    return lod;
  }

  #createSeats(places: readonly Matrix4[]): Object3D[] {
    return places.flatMap((place) =>
      this.#seats.map(({ name, matrix }) => {
        const seat = new Object3D();
        seat.name = name;
        seat.applyMatrix4(matrix.clone().premultiply(place));
        return seat;
      }),
    );
  }

  #createForm(
    shapes: readonly Shape[],
    spots: readonly StandingBusSpot[],
    places: readonly Matrix4[],
  ): Object3D {
    const form = new Object3D();
    for (const { geometry, material, surface } of shapes) {
      const mesh = this.#instances(geometry, material, places);
      mesh.castShadow = surface === 'lacquer';
      mesh.receiveShadow = surface !== 'glass';
      form.add(mesh);
    }
    const { geometry, material } = this.#bellows;
    form.add(this.#instances(geometry, material, foldMatrices(places)));
    spots.forEach(({ sign }, i) => {
      const cards = new Mesh(this.#cards, sign);
      cards.userData.shared = true;
      const place = places[i];
      if (place) cards.applyMatrix4(place);
      form.add(cards);
    });
    return form;
  }

  #instances(geometry: BufferGeometry, material: Material, places: readonly Matrix4[]): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, places.length);
    places.forEach((place, i) => {
      mesh.setMatrixAt(i, place);
    });
    mesh.computeBoundingSphere();
    // A tile that is taken away must leave the shapes for the next time
    mesh.userData.shared = true;
    return mesh;
  }
}
