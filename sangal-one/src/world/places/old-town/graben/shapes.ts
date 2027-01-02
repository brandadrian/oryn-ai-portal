import {
  BufferGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';

/** Shape, middle, size and turn of one piece of a joined shape */
type Piece = readonly [
  shape: BufferGeometry,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  turnX?: number,
  turnY?: number,
  turnZ?: number,
];

const emptyPictures = (count: number): Float32BufferAttribute =>
  new Float32BufferAttribute(new Float32Array(count * 2), 2);

/** Several shapes in one, in one colour per copy */
function join(pieces: readonly Piece[]): BufferGeometry {
  const matrix = new Matrix4();
  const positions: number[] = [];
  const normals: number[] = [];
  for (const [shape, x, y, z, width, height, depth, turnX = 0, turnY = 0, turnZ = 0] of pieces) {
    const copy = shape.index ? shape.toNonIndexed() : shape.clone();
    copy.applyMatrix4(
      matrix.compose(
        new Vector3(x, y, z),
        new Quaternion().setFromEuler(new Euler(turnX, turnY, turnZ, 'YXZ')),
        new Vector3(width, height, depth),
      ),
    );
    positions.push(...(copy.getAttribute('position').array as Float32Array));
    normals.push(...(copy.getAttribute('normal').array as Float32Array));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', emptyPictures(positions.length / 3));
  return geometry;
}

/** Wicker chair */
function createChair(cube: BufferGeometry, thin: BufferGeometry): BufferGeometry {
  const legs = [
    [-0.22, -0.2],
    [0.22, -0.2],
    [-0.22, 0.2],
    [0.22, 0.2],
  ] as const;
  return join([
    [cube, 0, 0.43, 0, 0.5, 0.06, 0.48],
    ...legs.map(([x, z]): Piece => [thin, x, 0.21, z, 0.035, 0.42, 0.035]),
    ...[-0.2, -0.1, 0, 0.1, 0.2].map((x): Piece => [
      cube,
      x,
      0.63,
      -0.25 + x * x * 0.9,
      0.075,
      0.36,
      0.03,
      -0.12,
    ]),
    [cube, 0, 0.82, -0.27, 0.44, 0.05, 0.04],
    ...[-1, 1].flatMap((side): Piece[] => [
      [cube, side * 0.27, 0.66, -0.02, 0.045, 0.04, 0.46],
      [cube, side * 0.27, 0.55, 0.16, 0.03, 0.24, 0.03],
      [cube, side * 0.27, 0.55, 0, 0.02, 0.22, 0.09],
      [cube, side * 0.27, 0.55, -0.16, 0.02, 0.22, 0.09],
    ]),
  ]);
}

const createTable = (cube: BufferGeometry, rod: BufferGeometry): BufferGeometry =>
  join([
    [new CylinderGeometry(0.5, 0.5, 1, 14), 0, 0.735, 0, 0.72, 0.035, 0.72],
    [rod, 0, 0.37, 0, 0.06, 0.72, 0.06],
    [cube, 0, 0.025, 0, 0.46, 0.03, 0.07],
    [cube, 0, 0.025, 0, 0.07, 0.03, 0.46],
  ]);

type Point3 = readonly [number, number, number];

/** Top of a square sunshade with its underside */
function createShade(): BufferGeometry {
  const corners: number[] = [];
  const add = (...points: readonly Point3[]): void => {
    corners.push(...points.flat());
  };
  for (let i = 0; i < 4; i++) {
    const first = (i * Math.PI) / 2 + Math.PI / 4;
    const second = first + Math.PI / 2;
    const left: Point3 = [0.7071 * Math.sin(first), 0, 0.7071 * Math.cos(first)];
    const right: Point3 = [0.7071 * Math.sin(second), 0, 0.7071 * Math.cos(second)];
    const top: Point3 = [0, 0.2, 0];
    const lower = ([x, , z]: Point3): Point3 => [x, -0.065, z];
    add(left, right, top, left, top, right, lower(left), lower(right), right);
    add(lower(left), right, left, lower(right), lower(left), right, right, lower(left), left);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
  geometry.setAttribute('uv', emptyPictures(corners.length / 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Pointed top of a granite post */
function createTip(): BufferGeometry {
  const geometry = new CylinderGeometry(0.02, 0.7071, 1, 4).rotateY(Math.PI / 4).toNonIndexed();
  geometry.computeVertexNormals();
  return geometry;
}

/** Bicycle with two wheels and a frame of tubes */
function createBike(cube: BufferGeometry): BufferGeometry {
  const wheel = new TorusGeometry(0.33, 0.022, 5, 18);
  const tube = (x: number, y: number, endX: number, endY: number, radius = 0.035): Piece => [
    cube,
    (x + endX) / 2,
    (y + endY) / 2,
    0,
    Math.hypot(endX - x, endY - y),
    radius,
    radius,
    0,
    0,
    Math.atan2(endY - y, endX - x),
  ];
  return join([
    [wheel, -0.52, 0.35, 0, 1, 1, 1],
    [wheel, 0.52, 0.35, 0, 1, 1, 1],
    tube(-0.52, 0.35, -0.14, 0.82),
    tube(-0.52, 0.35, 0, 0.3),
    tube(0, 0.3, -0.16, 0.92),
    tube(-0.13, 0.76, 0.38, 0.8),
    tube(0, 0.3, 0.38, 0.8),
    tube(0.52, 0.35, 0.34, 1),
    [cube, -0.18, 0.94, 0, 0.26, 0.05, 0.14],
    [cube, 0.36, 1, 0, 0.04, 0.04, 0.54],
  ]);
}

/** Furniture and other shapes of the street */
export interface StreetShapes {
  /** Round rod with eight sides */
  rod: BufferGeometry;
  /** Open thin rod */
  thin: BufferGeometry;
  chair: BufferGeometry;
  table: BufferGeometry;
  shade: BufferGeometry;
  tip: BufferGeometry;
  bike: BufferGeometry;
}

export function createStreetShapes(cube: BufferGeometry): StreetShapes {
  const rod = new CylinderGeometry(0.5, 0.5, 1, 8);
  const thin = new CylinderGeometry(0.5, 0.5, 1, 6, 1, true);
  return {
    rod,
    thin,
    chair: createChair(cube, thin),
    table: createTable(cube, rod),
    shade: createShade(),
    tip: createTip(),
    bike: createBike(cube),
  };
}
