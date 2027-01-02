// Model of the rental scooter from the parts in content/<year>/scooters.json, one geometry per livery.
// Parked scooters are one piece; the ridden one has a turning fork and wheels.
import * as THREE from 'three';
import type { ScootersContent } from '../../content/schemas/scooters';
import type { Context, Fill } from '../rendering/canvas-texture';

type Model = ScootersContent['model'];
type Livery = ScootersContent['liveries'][number];
type Part = (Model['body'] | Model['fork'] | Model['stand'])[number];
type Triple = [number, number, number];

const TYRE_THICKNESS = 0.27;
const TYRE_WIDTH = 0.1;
const RIM_SHARE = 0.62;
const SPOKES = 5;
/** The picture holds one field per livery, one for the battery and a white one for all plain surfaces */
const FIELD = { columns: 2, rows: 2, width: 128, height: 64, battery: 2 } as const;
const WHITE_UV: [number, number] = [0.75, 0.2];

export function paintLettering({ lettering, liveries }: ScootersContent) {
  return (canvas: Context, fillRect: Fill, width: number, height: number): void => {
    fillRect(0, 0, width, height, '#fff');
    canvas.textAlign = 'center';
    canvas.textBaseline = 'middle';
    canvas.font = lettering.font;
    const backgrounds = [...liveries.map((livery) => livery.paint), lettering.batteryColor];
    backgrounds.forEach((background, field) => {
      const left = (field % FIELD.columns) * FIELD.width;
      const top = Math.floor(field / FIELD.columns) * FIELD.height;
      fillRect(left, top, FIELD.width, FIELD.height, background);
      canvas.fillStyle = lettering.color;
      canvas.fillText(lettering.text, left + FIELD.width / 2, top + FIELD.height / 2);
    });
  };
}

export const LETTERING_SIZE = {
  width: FIELD.columns * FIELD.width,
  height: FIELD.rows * FIELD.height,
} as const;

interface Builder {
  addGeometry: (
    source: THREE.BufferGeometry,
    color: THREE.ColorRepresentation,
    matrix: THREE.Matrix4,
  ) => void;
  addQuad: (color: THREE.ColorRepresentation, corners: Triple[], uvs?: [number, number][]) => void;
  addTriangle: (color: THREE.ColorRepresentation, corners: Triple[]) => void;
  finish: () => THREE.BufferGeometry;
}

/** Collects triangles of many parts into one geometry, so that a scooter needs a single draw call */
function createBuilder(): Builder {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const tone = new THREE.Color();
  const corner = new THREE.Vector3();
  const addVertex = ([x, y, z]: Triple, uv: readonly number[]) => {
    positions.push(x, y, z);
    colors.push(tone.r, tone.g, tone.b);
    uvs.push(...uv);
  };
  return {
    addGeometry(source, color, matrix) {
      const geometry = source.index ? source.toNonIndexed() : source;
      const position = geometry.attributes.position as THREE.BufferAttribute;
      tone.set(color);
      for (let i = 0; i < position.count; i++) {
        corner.fromBufferAttribute(position, i).applyMatrix4(matrix);
        addVertex([corner.x, corner.y, corner.z], WHITE_UV);
      }
    },
    addQuad(color, corners, cornerUvs = []) {
      tone.set(color);
      for (const i of [0, 1, 2, 0, 2, 3]) addVertex(corners[i] ?? [0, 0, 0], cornerUvs[i] ?? WHITE_UV);
    },
    addTriangle(color, corners) {
      tone.set(color);
      corners.forEach((point) => {
        addVertex(point, WHITE_UV);
      });
    },
    finish() {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      return geometry;
    },
  };
}

export function placement(
  position: readonly number[],
  size: readonly number[],
  rotation: Triple = [0, 0, 0],
): THREE.Matrix4 {
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
  const [x = 0, y = 0, z = 0] = position;
  const [sx = 0, sy = 0, sz = 0] = size;
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), turn, new THREE.Vector3(sx, sy, sz));
}

export interface ScooterShapes {
  box: THREE.BufferGeometry;
  ball: THREE.BufferGeometry;
  tube: THREE.BufferGeometry;
  tyre: THREE.BufferGeometry;
  rim: THREE.BufferGeometry;
  tubeSides: number;
}

/** Unit shapes; a detailed scooter has rounder tubes and wheels. Box and ball are shared with other models */
export function createShapes(
  shared: { box: THREE.BufferGeometry; ball: THREE.BufferGeometry },
  isDetailed: boolean,
): ScooterShapes {
  const tubeSides = isDetailed ? 10 : 6;
  const wheelSegments = isDetailed ? 20 : 12;
  const tube = new THREE.CylinderGeometry(0.5, 0.5, 1, tubeSides);
  const tyre = new THREE.TorusGeometry(1, TYRE_THICKNESS, 6, wheelSegments);
  const rim = new THREE.TorusGeometry(1, 0.16, 4, wheelSegments);
  return { ...shared, tube, tyre, rim, tubeSides };
}

interface Kit {
  builder: Builder;
  shapes: ScooterShapes;
}

function addSingleTube(
  { builder, shapes }: Kit,
  from: readonly number[],
  to: readonly number[],
  radius: number,
  color: THREE.ColorRepresentation,
): void {
  const fromVector = new THREE.Vector3(...from);
  const toVector = new THREE.Vector3(...to);
  const direction = toVector.clone().sub(fromVector).normalize();
  const length = fromVector.distanceTo(toVector);
  const position = fromVector.clone().add(toVector).multiplyScalar(0.5);
  const quaternion = new THREE.Quaternion();
  quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  const matrix = new THREE.Matrix4();
  matrix.compose(position, quaternion, new THREE.Vector3(radius * 2, length, radius * 2));
  builder.addGeometry(shapes.tube, color, matrix);
}

export { addSingleTube };
export type { Kit, Part, Livery, Model, Triple, Builder };
export { createBuilder, TYRE_THICKNESS, TYRE_WIDTH, RIM_SHARE, SPOKES, FIELD };
