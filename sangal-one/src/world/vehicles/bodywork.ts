// Collects the triangles of a vehicle body into one geometry with vertex colours.
// The number plate is the only textured part, all other parts use a white spot of the paintwork picture.
import * as THREE from 'three';

/** A corner [x, y, z] in metres: x to the right, y up, z to the back. */
export type Corner = readonly [number, number, number];
/** A point of a side profile: [z, y, half width]. */
export type ProfilePoint = readonly [z: number, y: number, halfWidth: number];

/** Number of plates on the paintwork picture, two per row. */
export const PLATE_COUNT = 30;
const WHITE_UV = [0.5, 0.02] as const;
const PLATE = { height: 0.055, backWidth: 0.25, frontWidth: 0.2, frame: 0x1a1c1e } as const;
const TYRE = 0x0c0d0e;
const RUBBER = 0x1b1c1e;
const RIM = 0xa9aeb3;
const HUB = 0x4a4e52;

const unitBox = new THREE.BoxGeometry();
const unitWheel = new THREE.CylinderGeometry(0.5, 0.5, 1, 22);

export interface Bodywork {
  /** Extrudes a side profile across the car, closed by its edges. */
  hull: (
    color: THREE.ColorRepresentation,
    points: readonly ProfilePoint[],
    edge?: THREE.ColorRepresentation,
  ) => void;
  /** A face on both sides, or on one side only (1 right, -1 left). Corners are profile points. */
  side: (color: THREE.ColorRepresentation, points: readonly ProfilePoint[], only?: number) => void;
  flat: (color: THREE.ColorRepresentation, ...corners: Corner[]) => void;
  block: (color: THREE.ColorRepresentation, at: Corner, size: Corner, tilt?: number) => void;
  /** Two blocks mirrored at the middle of the car */
  pair: (color: THREE.ColorRepresentation, at: Corner, size: Corner, tilt?: number) => void;
  /** Number plate with its middle at (0, y, z): wide at the back, narrow at the front */
  plate: (y: number, z: number, isBack?: boolean) => void;
  wheels: (halfWidth: number, radius: number, axles: readonly number[], width?: number) => void;
  finish: () => THREE.BufferGeometry;
}

interface Arrays {
  positions: number[];
  colors: number[];
  uvs: number[];
}

function addFace(arrays: Arrays, color: THREE.Color, corners: readonly Corner[]): void {
  const first = corners[0];
  if (!first) return;
  for (let i = 2; i < corners.length; i++) {
    for (const point of [first, corners[i - 1], corners[i]]) {
      if (!point) continue;
      arrays.positions.push(...point);
      arrays.colors.push(color.r, color.g, color.b);
      arrays.uvs.push(...WHITE_UV);
    }
  }
}

function addShape(
  arrays: Arrays,
  color: THREE.Color,
  shape: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
): void {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  const position = geometry.attributes.position;
  const corner = new THREE.Vector3();
  if (!position) return;
  for (let i = 0; i < position.count; i++) {
    corner.fromBufferAttribute(position, i).applyMatrix4(matrix);
    arrays.positions.push(corner.x, corner.y, corner.z);
    arrays.colors.push(color.r, color.g, color.b);
    arrays.uvs.push(...WHITE_UV);
  }
}

function placement([x, y, z]: Corner, [sx, sy, sz]: Corner, tilt = 0, roll = 0): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, roll)),
    new THREE.Vector3(sx, sy, sz),
  );
}

/** Texture coordinates of plate `number` on the paintwork picture, in the order of the corners. */
function plateUvs(number: number, isBack: boolean): number[] {
  const i = number % PLATE_COUNT;
  const left = (i % 2) * 0.5 + (isBack ? 0.002 : 0.288);
  const right = left + (isBack ? 0.28 : 0.207);
  const top = 1 - (i >> 1) / 16 - 0.002;
  const bottom = top - 0.0595;
  return [left, bottom, right, bottom, right, top, left, bottom, right, top, left, top];
}

function createWheels(arrays: Arrays, color: THREE.Color) {
  const wheel = (paint: number, at: Corner, size: Corner) => {
    addShape(arrays, color.set(paint), unitWheel, placement(at, size, 0, Math.PI / 2));
  };
  return (halfWidth: number, radius: number, axles: readonly number[], width = 0.22) => {
    for (const side of [-1, 1])
      for (const z of axles) {
        const outer = radius * 2.34;
        wheel(TYRE, [side * (halfWidth - 0.09), radius + 0.03, z], [outer, 0.2, outer]);
        wheel(RUBBER, [side * (halfWidth - width / 2 + 0.03), radius, z], [radius * 2, width, radius * 2]);
        const rim = radius * 1.24;
        wheel(RIM, [side * (halfWidth - width / 2 + 0.045), radius, z], [rim, width, rim]);
        const hub = radius * 0.5;
        wheel(HUB, [side * (halfWidth - width / 2 + 0.055), radius, z], [hub, width, hub]);
      }
  };
}

function createHull(face: (color: THREE.ColorRepresentation, corners: readonly Corner[]) => void) {
  return (color: THREE.ColorRepresentation, points: readonly ProfilePoint[], edge = color) => {
    const contour = points.map(([z, y]) => new THREE.Vector2(z, y));
    for (const triangle of THREE.ShapeUtils.triangulateShape(contour, []))
      for (const side of [-1, 1])
        face(
          color,
          triangle.map((i): Corner => {
            const [z, y, height] = points[i] ?? [0, 0, 0];
            return [side * height, y, z];
          }),
        );
    points.forEach(([z, y, height], i) => {
      const [nextZ, nextY, nextH] = points[(i + 1) % points.length] ?? points[0] ?? [0, 0, 0];
      face(edge, [
        [-height, y, z],
        [height, y, z],
        [nextH, nextY, nextZ],
        [-nextH, nextY, nextZ],
      ]);
    });
  };
}

/** `number` chooses the number plate. */
export function createBodywork(number = 0): Bodywork {
  const arrays: Arrays = { positions: [], colors: [], uvs: [] };
  const color = new THREE.Color();
  const face = (paint: THREE.ColorRepresentation, corners: readonly Corner[]) => {
    addFace(arrays, color.set(paint), corners);
  };
  const box = (paint: THREE.ColorRepresentation, at: Corner, size: Corner, tilt = 0) => {
    addShape(arrays, color.set(paint), unitBox, placement(at, size, tilt));
  };
  return {
    hull: createHull(face),
    side(paint, points, only = 0) {
      for (const side of only ? [only] : [-1, 1])
        face(
          paint,
          points.map(([z, y, height]): Corner => [side * height, y, z]),
        );
    },
    flat: (paint, ...corners) => {
      face(paint, corners);
    },
    block: box,
    pair(paint, [x, y, z], size, tilt = 0) {
      for (const side of [-1, 1]) box(paint, [side * x, y, z], size, tilt);
    },
    plate(y, z, isBack = false) {
      const heightH = PLATE.height;
      const width = isBack ? PLATE.backWidth : PLATE.frontWidth;
      const corners = [
        [-width, y - heightH],
        [width, y - heightH],
        [width, y + heightH],
        [-width, y + heightH],
      ].map(([x = 0, cy = 0]): Corner => [isBack ? x : -x, cy, z + (isBack ? 0.012 : -0.012)]);
      box(PLATE.frame, [0, y, z], [width * 2 + 0.03, heightH * 2 + 0.03, 0.02]);
      face(0xffffff, corners);
      arrays.uvs.splice(-12, 12, ...plateUvs(number, isBack));
    },
    wheels: createWheels(arrays, color),
    finish() {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(arrays.positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(arrays.colors, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(arrays.uvs, 2));
      geometry.computeVertexNormals();
      return geometry;
    },
  };
}
