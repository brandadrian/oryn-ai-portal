import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  BufferGeometry,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Object3D,
} from 'three';
import { addMesh, createGeometry } from '../../rendering/meshes';

type Triple = readonly [number, number, number];
/** Cut through a body: height, half the width, depth to the front and to the back, middle from back to front. */
export type Ring = readonly [height: number, half: number, front: number, back?: number, middle?: number];
type Gloss = 'matt' | 'shiny' | 'silk';
/** A colour is matt unless it says otherwise. */
export type Paint = number | readonly [gloss: Gloss, color: number];

export interface ModelKit {
  /** Starts a new list of parts, all lists share their shapes and materials. */
  parts: () => ModelParts;
  ball: BufferGeometry;
}

export const shiny = (color: number): Paint => ['shiny', color];
export const silk = (color: number): Paint => ['silk', color];

interface PartLists {
  position: number[];
  normal: number[];
  color: number[];
  index: number[];
}

const NO_TURN: Triple = [0, 0, 0];
const FULL_SIZE: Triple = [1, 1, 1];

const createCloth = (roughness: number, metalness: number) =>
  new MeshStandardMaterial({ vertexColors: true, roughness, metalness, side: DoubleSide });

/** A flat lid on the lowest and on the highest ring. */
function closeEnds(rings: readonly Ring[], segments: number, corners: number[], index: number[]): void {
  for (const j of [0, rings.length - 1]) {
    const middle = corners.length / 3;
    const [height = 0, , , , ahead = 0] = rings[j] ?? [];
    corners.push(0, height, ahead);
    for (let i = 0; i < segments; i++) {
      const corner = j * (segments + 1) + i;
      if (j) index.push(middle, corner, corner + 1);
      else index.push(middle, i + 1, i);
    }
  }
}

/** Lays a skin over the rings, from the lowest to the highest, closed at both ends. */
export function createLoft(rings: readonly Ring[], segments: number): BufferGeometry {
  const corners: number[] = [];
  const index: number[] = [];
  const perRing = segments + 1;
  for (const [height, half, front, back = front, middle = 0] of rings)
    for (let i = 0; i <= segments; i++) {
      const turn = (i / segments) * Math.PI * 2;
      const ahead = Math.cos(turn);
      corners.push(Math.sin(turn) * half, height, middle + ahead * (ahead > 0 ? front : back));
    }
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < segments; i++) {
      const corner = j * perRing + i;
      index.push(corner, corner + 1, corner + perRing);
      index.push(corner + 1, corner + perRing + 1, corner + perRing);
    }
  closeEnds(rings, segments, corners, index);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** What all models share: the basic shapes and the three kinds of cloth. */
class SharedShapes {
  readonly ball: BufferGeometry;
  readonly rod: BufferGeometry;
  readonly cube = new BoxGeometry();
  readonly segments: number;
  readonly materials = {
    matt: createCloth(0.8, 0),
    shiny: createCloth(0.3, 0.5),
    silk: createCloth(0.36, 0.32),
  };

  constructor(hasDetail: boolean) {
    this.segments = hasDetail ? 22 : 12;
    this.ball = new SphereGeometry(0.5, hasDetail ? 16 : 9, hasDetail ? 12 : 7);
    this.rod = new CylinderGeometry(0.5, 0.5, 1, hasDetail ? 10 : 6);
  }
}

/** Collects the parts of a model and joins them into one mesh per material. */
export class ModelParts {
  readonly #shared: SharedShapes;
  readonly #lists = new Map<Gloss, PartLists>();

  constructor(shared: SharedShapes) {
    this.#shared = shared;
  }

  ball(paint: Paint, at: Triple, size: Triple, turn?: Triple): this {
    return this.add(this.#shared.ball, paint, at, size, turn);
  }

  rod(paint: Paint, at: Triple, size: Triple, turn?: Triple): this {
    return this.add(this.#shared.rod, paint, at, size, turn);
  }

  cube(paint: Paint, at: Triple, size: Triple, turn?: Triple): this {
    return this.add(this.#shared.cube, paint, at, size, turn);
  }

  loft(paint: Paint, rings: readonly Ring[], at: Triple = [0, 0, 0]): this {
    return this.add(createLoft(rings, this.#shared.segments), paint, at, FULL_SIZE);
  }

  add(shape: BufferGeometry, paint: Paint, at: Triple, size: Triple, turn: Triple = NO_TURN): this {
    const [gloss, tint] = typeof paint === 'number' ? (['matt', paint] as const) : paint;
    const matrix = new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...turn)),
      new Vector3(...size),
    );
    const geometry = shape.clone().applyMatrix4(matrix);
    const { position, normal } = geometry.attributes;
    if (!position || !normal || !geometry.index)
      throw new Error('A part needs corners, normals and an index');
    const lists = this.#listsOf(gloss);
    const firstCorner = lists.position.length / 3;
    const { r: red, g: green, b: blue } = new Color(tint);
    lists.position.push(...position.array);
    lists.normal.push(...normal.array);
    for (let i = 0; i < position.count; i++) lists.color.push(red, green, blue);
    for (const corner of geometry.index.array) lists.index.push(corner + firstCorner);
    return this;
  }

  addTo(parent: Object3D): void {
    for (const [gloss, { index, ...lists }] of this.#lists) {
      const geometry = createGeometry(lists);
      geometry.setIndex(index);
      addMesh(parent, geometry, this.#shared.materials[gloss]).castShadow = false;
    }
  }

  #listsOf(gloss: Gloss): PartLists {
    let lists = this.#lists.get(gloss);
    if (!lists) {
      lists = { position: [], normal: [], color: [], index: [] };
      this.#lists.set(gloss, lists);
    }
    return lists;
  }
}

export function createModelKit(hasDetail: boolean): ModelKit {
  const shared = new SharedShapes(hasDetail);
  return { parts: () => new ModelParts(shared), ball: shared.ball };
}
