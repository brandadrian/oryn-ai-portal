import { Object3D, ShapeUtils, Vector2, type BufferGeometry, type Material, type Matrix4 } from 'three';
import type { Position } from '../../shared/geometry';
import type { Copy } from '../rendering/meshes';
import type { Corners } from './face-batch';
import type { Size } from './shape-builder';

/** Flat lists of the corners and of their places in the picture, three corners per triangle */
export type Triangles = [positions: number[], uvs: number[]];
type TriangleUvs = readonly [number, number, number, number, number, number];
/** Direction, or direction and tilt to the side */
export type Turn = number | readonly [turn: number, tilt: number];

interface PartCopies {
  kind: string;
  cell: string;
  copies: Copy[];
}

const WHITE = 0xffffff;
/** Parts of the old town are drawn in cells of this size, so that far cells can show less detail. */
export const CELL_M = 85;
const METRES_PER_PICTURE = 5;
const HALF_PICTURE: TriangleUvs = [0, 0, 1, 0, 1, 1];

/**
 * Collects everything that is drawn together: the old town, one quarter of a tile or one landmark.
 * Faces are joined per material, boxes and parts of the facade kit per body.
 */
export class CityBatch {
  readonly faces = new Map<Material, Triangles>();
  readonly boxes = new Map<BufferGeometry, Copy[]>();
  readonly parts = new Map<string, PartCopies>();
  readonly #cube: BufferGeometry;
  readonly #cell: string;
  readonly #pose = new Object3D();

  /** Without the name of a cell the parts are sorted into cells of CELL_M. */
  constructor(cube: BufferGeometry, cell = '') {
    this.#cube = cube;
    this.#cell = cell;
  }

  triangle(
    material: Material,
    [first, second, third]: readonly [Position, Position, Position],
    uvs: readonly number[] = HALF_PICTURE,
  ): void {
    const [positions, pictures] = this.trianglesOf(material);
    positions.push(...first, ...second, ...third);
    pictures.push(...uvs);
  }

  /** Corners from the bottom left, counter-clockwise. The picture is repeated across and up. */
  quad(material: Material, [first, second, third, fourth]: Corners, across = 1, up = 1): void {
    this.triangle(material, [first, second, third], [0, 0, across, 0, across, up]);
    this.triangle(material, [first, third, fourth], [0, 0, across, up, 0, up]);
  }

  /** Part of a picture: `area` is its left, bottom, right and top edge, from 0 to 1. */
  picture(
    material: Material,
    [first, second, third, fourth]: Corners,
    [left, bottom, right, top]: readonly [number, number, number, number],
  ): void {
    this.triangle(material, [first, second, third], [left, bottom, right, bottom, right, top]);
    this.triangle(material, [first, third, fourth], [left, bottom, right, top, left, top]);
  }

  /** Flat area with any outline. */
  area(material: Material, outline: readonly (readonly [x: number, z: number])[], height: number): void {
    const corners = outline.map(([x, z]) => new Vector2(x, z));
    for (const triangle of ShapeUtils.triangulateShape(corners, [])) {
      const [positions, uvs] = this.trianglesOf(material);
      for (const index of triangle) {
        const { x, y: z } = corners[index] ?? { x: 0, y: 0 };
        positions.push(x, height, z);
        uvs.push(x / METRES_PER_PICTURE, z / METRES_PER_PICTURE);
      }
    }
  }

  /** `at` is the middle of the body above the ground, the ground itself is added later. */
  box(at: Readonly<Position>, size: Size, color: number, turn = 0, body = this.#cube): void {
    this.#pose.rotation.set(0, turn, 0, 'XYZ');
    this.addCopy(body, this.#poseAt(at, size), color);
  }

  /** For bodies that are turned in more than one direction. */
  addCopy(body: BufferGeometry, matrix: Matrix4, color: number): void {
    const copies = this.boxes.get(body);
    if (copies) copies.push([matrix, color]);
    else this.boxes.set(body, [[matrix, color]]);
  }

  /** Part of the facade kit, `kind` is its name in the PartCatalog. */
  part(kind: string, at: Readonly<Position>, size: Size, turn: Turn, color = WHITE): void {
    const [direction, tilt] = typeof turn === 'number' ? [turn, 0] : turn;
    this.#pose.rotation.set(0, direction, tilt, 'YXZ');
    const copy: Copy = [this.#poseAt(at, size), color];
    const cell = this.#cell || `${Math.floor(at[0] / CELL_M)},${Math.floor(at[2] / CELL_M)}`;
    const key = `${kind}|${cell}`;
    const known = this.parts.get(key);
    if (known) known.copies.push(copy);
    else this.parts.set(key, { kind, cell, copies: [copy] });
  }

  trianglesOf(material: Material): Triangles {
    let triangles = this.faces.get(material);
    if (!triangles) {
      triangles = [[], []];
      this.faces.set(material, triangles);
    }
    return triangles;
  }

  #poseAt(at: Readonly<Position>, size: Size): Matrix4 {
    this.#pose.position.set(...at);
    this.#pose.scale.set(...size);
    this.#pose.updateMatrix();
    return this.#pose.matrix.clone();
  }
}
