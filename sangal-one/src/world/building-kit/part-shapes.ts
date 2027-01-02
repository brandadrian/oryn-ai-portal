// Bodies of the facade kit. They are one metre wide and high, so that a part only has to be scaled
import { Color, Path, Shape, type BufferGeometry } from 'three';
import { createGeometry } from '../rendering/meshes';

/** Middle of the back, size and colour of a box. `isFlat` leaves out everything except the front. */
export type PartBox = readonly [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: number,
  isFlat?: boolean,
];
type Corner = readonly [number, number, number];
type Face = readonly [Corner, Corner, Corner, Corner];

const TRIANGLES = [0, 1, 2, 0, 2, 3] as const;

/** One body from several boxes with a colour each. */
export function createBoxes(boxes: readonly PartBox[]): BufferGeometry {
  const lists = { position: [], normal: [], color: [], uv: [] } as Record<string, number[]>;
  const { position = [], normal = [], color = [], uv = [] } = lists;
  const addFace = (tone: Color, direction: Corner, face: Face) => {
    for (const index of TRIANGLES) {
      position.push(...face[index]);
      normal.push(...direction);
      color.push(tone.r, tone.g, tone.b);
      uv.push(Number(index === 1 || index === 2), Number(index > 1));
    }
  };
  for (const box of boxes) {
    const tone = new Color(box[6]);
    for (const [direction, face] of facesOf(box)) addFace(tone, direction, face);
  }
  return createGeometry({ position, normal, color, uv });
}

/** The back is never seen, so it is left out. */
// prettier-ignore
function facesOf([x, y, back, width, height, depth, , isFlat]: PartBox): [direction: Corner, face: Face][] {
  const [left, right, bottom, top] = [x - width / 2, x + width / 2, y - height / 2, y + height / 2];
  const front = back + depth;
  const faces: [Corner, Face][] = [
    [[0, 0, 1], [[left, bottom, front], [right, bottom, front], [right, top, front], [left, top, front]]],
  ];
  if (!isFlat)
    faces.push(
      [[-1, 0, 0], [[left, bottom, back], [left, bottom, front], [left, top, front], [left, top, back]]],
      [[1, 0, 0], [[right, bottom, front], [right, bottom, back], [right, top, back], [right, top, front]]],
      [[0, 1, 0], [[left, top, front], [right, top, front], [right, top, back], [left, top, back]]],
      [[0, -1, 0], [[left, bottom, back], [right, bottom, back], [right, bottom, front], [left, bottom, front]]],
    );
  return faces;
}

/** Roof of an oriel that leans against the wall. The profile is a list of width and height from bottom to top. */
// prettier-ignore
export function createOrielRoof(profile: readonly (readonly [width: number, height: number])[]): BufferGeometry {
  const position: number[] = [];
  const addFace = (...[first, second, third, fourth]: Face) =>
    position.push(...first, ...second, ...third, ...first, ...third, ...fourth);
  for (const [index, [upper, high]] of profile.slice(1).entries()) {
    const [lower, low] = profile[index] ?? [0, 0];
    addFace([-lower / 2, low, lower], [lower / 2, low, lower], [upper / 2, high, upper], [-upper / 2, high, upper]);
    addFace([lower / 2, low, lower], [lower / 2, low, 0], [upper / 2, high, 0], [upper / 2, high, upper]);
    addFace([-lower / 2, low, 0], [-lower / 2, low, lower], [-upper / 2, high, upper], [-upper / 2, high, 0]);
  }
  const width = profile[0]?.[0] ?? 0;
  const half = width / 2;
  addFace([-half, 0, 0], [half, 0, 0], [half, 0, width], [-half, 0, width]);
  const geometry = createGeometry({ position });
  geometry.computeVertexNormals();
  return geometry;
}

/** Opening with a round arch, its middle is at zero. */
export const createArch = (width: number, height: number): Shape => drawArch(new Shape(), width, height);
export const createArchHole = (width: number, height: number): Path => drawArch(new Path(), width, height);

function drawArch<Outline extends Path>(outline: Outline, width: number, height: number): Outline {
  const spring = height / 2 - width / 2;
  outline.moveTo(-width / 2, -height / 2);
  outline.lineTo(width / 2, -height / 2);
  outline.lineTo(width / 2, spring);
  outline.absarc(0, spring, width / 2, 0, Math.PI, false);
  outline.lineTo(-width / 2, -height / 2);
  return outline;
}

/** Puts a picture over the whole arch. An arch without this repeats it every metre. */
export function fitPictureToArch(geometry: BufferGeometry, width: number, height: number): void {
  const { position, uv } = geometry.attributes;
  if (!position || !uv) return;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / width + 0.5, (position.getY(i) + height / 2) / height);
}
