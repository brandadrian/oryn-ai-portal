import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type Mesh,
  type Object3D,
} from 'three';
import type { Position } from '../../shared/geometry';
import { addMesh, createGeometry } from '../rendering/meshes';
import type { Size } from './shape-builder';

type Place = Readonly<Position>;
export type BodyShapes = Record<'ball' | 'post' | 'column' | 'octagon' | 'cone' | 'cube', BufferGeometry>;

/** Bodies one metre wide and high. `post` has 10 sides, `column` 24. */
export const createBodyShapes = (): BodyShapes => ({
  ball: new SphereGeometry(0.5, 12, 9),
  post: new CylinderGeometry(0.5, 0.5, 1, 10),
  column: new CylinderGeometry(0.5, 0.5, 1, 24),
  octagon: new CylinderGeometry(0.5, 0.5, 1, 8).rotateY(Math.PI / 8),
  cone: new ConeGeometry(0.5, 1, 10),
  cube: new BoxGeometry(),
});

export interface Pose {
  size?: Size;
  /** Around the upright axis */
  turn?: number;
  /** Forwards */
  pitch?: number;
  /** To the side */
  roll?: number;
}
const WHOLE: Size = [1, 1, 1];
/** Radius at an angle around the middle */
export type Outline = (angle: number) => number;

const compose = (at: Place, { size = WHOLE, turn = 0, pitch = 0, roll = 0 }: Pose): Matrix4 =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(pitch, turn, roll, 'YXZ')),
    new Vector3(...size),
  );

/** Collects shaped bodies with a colour each and makes one mesh of them, for fountains, statues and towers. */
export class BodyCollector {
  readonly shapes: BodyShapes;
  /** Everything that is added is placed relative to this */
  readonly origin = new Matrix4();
  readonly #positions: number[] = [];
  readonly #normals: number[] = [];
  readonly #colors: number[] = [];

  constructor(shapes: BodyShapes, at: Place = [0, 0, 0], turn = 0) {
    this.shapes = shapes;
    this.moveTo(at, turn);
  }

  moveTo(at: Place, turn = 0, scale = 1): this {
    this.origin.compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(0, turn, 0)),
      new Vector3(scale, scale, scale),
    );
    return this;
  }

  add(shape: keyof BodyShapes | BufferGeometry, color: number, at: Place, pose: Pose = {}): this {
    return this.addWith(typeof shape === 'string' ? this.shapes[shape] : shape, color, compose(at, pose));
  }

  addWith(shape: BufferGeometry, color: number, matrix: Matrix4): this {
    const body = shape.index ? shape.toNonIndexed() : shape.clone();
    body.applyMatrix4(this.origin.clone().multiply(matrix));
    const { position, normal } = body.attributes;
    if (!position || !normal) throw new Error('A body needs positions and normals');
    const tone = new Color(color);
    // One by one, because a spread of a large body is too much for the stack
    for (const value of position.array) this.#positions.push(value);
    for (const value of normal.array) this.#normals.push(value);
    for (let i = 0; i < position.count; i++) this.#colors.push(tone.r, tone.g, tone.b);
    return this;
  }

  /** Arm, leg or branch between two places with a round end. */
  limb(from: Place, to: Place, radius: number, color: number, endRadius = radius): this {
    const [start, end] = [new Vector3(...from), new Vector3(...to)];
    const direction = end.clone().sub(start);
    const length = direction.length();
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize());
    this.addWith(
      new CylinderGeometry(endRadius, radius, length, 8),
      color,
      new Matrix4().compose(start.add(end).multiplyScalar(0.5), turn, new Vector3(1, 1, 1)),
    );
    const width = endRadius * 2;
    return this.add('ball', color, to, { size: [width, width, width] });
  }

  /** Round body from a list of radius and height. */
  lathe(
    profile: readonly (readonly [radius: number, height: number])[],
    sides: number,
    color: number,
    at: Place = [0, 0, 0],
    pose: Pose = {},
  ): this {
    const points = profile.map(([radius, height]) => new Vector2(radius, height));
    return this.add(new LatheGeometry(points, sides), color, at, pose);
  }

  /** Flat ring or, without a hole, a flat disc with any outline. */
  ring(
    outer: Outline,
    hole: Outline | null,
    [bottom, height]: readonly [number, number],
    color: number,
    steps = 72,
  ): this {
    const shape = drawOutline(new Shape(), outer, steps);
    if (hole) shape.holes.push(drawOutline(new Path(), hole, steps));
    const body = new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
    return this.add(body, color, [0, bottom, 0]);
  }

  /** Draws relative to another place and returns to the former one afterwards. */
  within(at: Place, pose: Pose, draw: () => void): this {
    const former = this.origin.clone();
    this.origin.multiply(compose(at, pose));
    draw();
    this.origin.copy(former);
    return this;
  }

  /** The material must use the colours of the corners, for example `kit.materials.painted`. */
  addTo(parent: Object3D, material: Material): Mesh {
    const geometry = createGeometry({
      position: this.#positions,
      normal: this.#normals,
      color: this.#colors,
    });
    return addMesh(parent, geometry, material);
  }
}

function drawOutline<Line extends Path>(line: Line, radiusAt: Outline, steps: number): Line {
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const radius = radiusAt(angle);
    const [x, y] = [radius * Math.cos(angle), radius * Math.sin(angle)];
    if (i) line.lineTo(x, y);
    else line.moveTo(x, y);
  }
  return line;
}
