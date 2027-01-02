import { Color, Object3D, type BufferGeometry, type Material } from 'three';
import type { Position } from '../../../shared/geometry';
import { addMesh, createGeometry } from '../../rendering/meshes';

type Triple = Readonly<Position>;

interface PartOptions {
  /** Turn around the x, y and z axis. */
  turn?: Triple;
  material?: Material;
}

/** Takes coloured shapes: shape, colour, place, size. */
export interface PartTaker {
  add(shape: BufferGeometry, color: number, at: Triple, size?: Triple, options?: PartOptions): PartTaker;
}

interface PartLists {
  position: number[];
  normal: number[];
  color: number[];
  uv: number[];
  index: number[];
}

const FULL_SIZE: Triple = [1, 1, 1];
const NO_TURN: Triple = [0, 0, 0];

/** Collects coloured shapes and merges them into one mesh per material. */
export class PartCollector implements PartTaker {
  #material: Material;
  #lists = new Map<Material, PartLists>();
  #place = new Object3D();

  /** `material` is used for all parts that do not ask for another one. */
  constructor(material: Material) {
    this.#material = material;
  }

  /** A shape that has its own colours per corner keeps them, `color` is ignored then. */
  add(shape: BufferGeometry, color: number, at: Triple, size = FULL_SIZE, options: PartOptions = {}): this {
    const { turn = NO_TURN, material = this.#material } = options;
    this.#place.position.set(...at);
    this.#place.scale.set(...size);
    this.#place.rotation.set(...turn);
    this.#place.updateMatrix();
    this.#append(shape.clone().applyMatrix4(this.#place.matrix), color, material);
    return this;
  }

  /** Takes parts for a place that lies `up` and `forward` metres away from the origin. */
  shifted(up: number, forward: number): PartTaker {
    const taker: PartTaker = {
      add: (shape, color, [x, y, z], size, options) => {
        this.add(shape, color, [x, y + up, z + forward], size, options);
        return taker;
      },
    };
    return taker;
  }

  build(parent: Object3D): void {
    for (const [material, { index, ...lists }] of this.#lists) {
      const geometry = createGeometry(lists);
      geometry.setIndex(index);
      const mesh = addMesh(parent, geometry, material);
      mesh.castShadow = false;
      // The crowd batch must not take it apart
      mesh.userData.own = true;
    }
  }

  #append(geometry: BufferGeometry, color: number, material: Material): void {
    const lists = this.#listsFor(material);
    const first = lists.position.length / 3;
    const { position, normal, uv, color: ownColors } = geometry.attributes;
    if (!position || !normal || !uv) throw new Error('A part of a figure needs positions, normals and uv');
    lists.position.push(...position.array);
    lists.normal.push(...normal.array);
    lists.uv.push(...uv.array);
    if (ownColors) lists.color.push(...ownColors.array);
    else {
      const tone = new Color(color);
      for (let i = 0; i < position.count; i++) lists.color.push(tone.r, tone.g, tone.b);
    }
    if (!geometry.index) throw new Error('A part of a figure needs an index');
    for (const corner of geometry.index.array) lists.index.push(corner + first);
  }

  #listsFor(material: Material): PartLists {
    const known = this.#lists.get(material);
    if (known) return known;
    const lists: PartLists = { position: [], normal: [], color: [], uv: [], index: [] };
    this.#lists.set(material, lists);
    return lists;
  }
}
