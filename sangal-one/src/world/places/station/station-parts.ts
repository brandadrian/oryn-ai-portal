import {
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Material,
} from 'three';
import type { PartCatalog } from '../../building-kit/part-catalog';

/** Sharp edges: every triangle keeps its own corners */
const flat = (shape: BufferGeometry): BufferGeometry => {
  const body = shape.toNonIndexed();
  body.computeVertexNormals();
  return body;
};

const outline = (points: readonly (readonly [number, number])[]): Shape => {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return shape;
};

/** Curved gable above the axes of the station building */
function createGable(): BufferGeometry {
  const half: [number, number][] = [
    [-1.35, 0],
    [-1.5, 0.9],
    [-1.15, 1.1],
    [-1.2, 1.9],
    [-0.8, 2.3],
    [-0.72, 3],
    [-0.35, 3.35],
    [0, 3.9],
  ];
  const mirrored = half
    .slice(0, -1)
    .reverse()
    .map(([x, y]): [number, number] => [-x, y]);
  return new ExtrudeGeometry(outline([...half, ...mirrored]), { depth: 0.5, bevelEnabled: false });
}

/** Dormer with a round roof */
function createDormer(): BufferGeometry {
  const points: [number, number][] = [
    [-0.85, 0],
    [0.85, 0],
  ];
  for (let i = 0; i <= 8; i++)
    points.push([0.85 * Math.cos((i * Math.PI) / 8), 0.75 + 0.8 * Math.sin((i * Math.PI) / 8)]);
  return new ExtrudeGeometry(outline(points), { depth: 2.4, bevelEnabled: false });
}

/** Block with a round arch cut out from below */
function createArchBlock(): BufferGeometry {
  const points: [number, number][] = [
    [-0.5, 1],
    [-0.5, 0],
  ];
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI - (i * Math.PI) / 10;
    points.push([0.46 * Math.cos(angle), 0.86 * Math.sin(angle)]);
  }
  points.push([0.5, 0], [0.5, 1]);
  return new ExtrudeGeometry(outline(points), { depth: 1, bevelEnabled: false });
}

/** Adds the own parts of the station to the catalog of the facade kit, all in one colour per copy */
export function addStationParts(parts: PartCatalog, cube: BufferGeometry, plain: Material): void {
  Object.assign(parts, {
    stBox: [cube, plain],
    stCyl: [new CylinderGeometry(0.5, 0.5, 1, 10), plain],
    stPyr: [flat(new CylinderGeometry(0, 0.7071, 1, 4).rotateY(Math.PI / 4)), plain],
    stBall: [new SphereGeometry(0.5, 10, 7), plain],
    stGable: [createGable(), plain],
    stDorm: [createDormer(), plain],
    stOct: [flat(new CylinderGeometry(0.5, 0.5, 1, 8)), plain],
    stFlare: [flat(new CylinderGeometry(0.5, 0.36, 1, 8)), plain],
    stTent: [flat(new CylinderGeometry(0.03, 0.5, 1, 8)), plain],
    stRing: [new TorusGeometry(0.5, 0.09, 6, 20), plain],
    stArch: [createArchBlock(), plain],
  });
}
