import { BoxGeometry, CylinderGeometry, SphereGeometry, type BufferGeometry } from 'three';
import { createGeometry } from '../../rendering/meshes';

/** A horizontal cut through a body: height, half width, depth to the front, depth to the back, middle z. */
export type Ring = readonly [y: number, halfWidth: number, front: number, back: number, z?: number];

/** The shapes the player's figures are built from. */
export interface FigureShapes {
  isFine: boolean;
  cube: BufferGeometry;
  ball: BufferGeometry;
  /** A new ball with more corners, to be formed into a head. */
  createFineBall: () => BufferGeometry;
  rod: (top: number, bottom: number, length: number) => BufferGeometry;
  /** A skin over rings. `isCapped` closes both ends. */
  loft: (rings: readonly Ring[], isCapped?: boolean) => BufferGeometry;
}

/** More corners for the head than for a simple ball. */
const HEAD_DETAIL = 1.6;

/** `isFine` is false for slow devices, the shapes then have fewer corners. */
export function createFigureShapes(isFine: boolean): FigureShapes {
  const createBall = (detail: number) =>
    new SphereGeometry(0.5, isFine ? 18 * detail : 10, isFine ? 14 * detail : 8);
  return {
    isFine,
    cube: new BoxGeometry(),
    ball: createBall(1),
    createFineBall: () => createBall(HEAD_DETAIL),
    rod: (top, bottom, length) => new CylinderGeometry(top, bottom, length, isFine ? 10 : 6),
    loft: (rings, isCapped = true) => loft(rings, isFine ? 28 : 16, isCapped),
  };
}

interface Skin {
  position: number[];
  uv: number[];
  index: number[];
}

function loft(rings: readonly Ring[], segments: number, isCapped: boolean): BufferGeometry {
  const skin: Skin = { position: [], uv: [], index: [] };
  for (const ring of rings) addRing(skin, ring, segments);
  const perRing = segments + 1;
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < segments; i++) {
      const low = j * perRing + i;
      const high = low + perRing;
      skin.index.push(low, low + 1, high, low + 1, high + 1, high);
    }
  if (isCapped) {
    addCap(skin, rings[0], (center, i) => [center, i + 1, i], segments);
    const last = (rings.length - 1) * perRing;
    addCap(skin, rings.at(-1), (center, i) => [center, last + i, last + i + 1], segments);
  }
  const geometry = createGeometry({ position: skin.position, uv: skin.uv });
  geometry.setIndex(skin.index);
  geometry.computeVertexNormals();
  return geometry;
}

function addRing(skin: Skin, [y, halfWidth, front, back, z = 0]: Ring, segments: number): void {
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const ahead = Math.cos(angle);
    skin.position.push(Math.sin(angle) * halfWidth, y, z + ahead * (ahead > 0 ? front : back));
    skin.uv.push(i / segments, y * 1.6);
  }
}

function addCap(
  skin: Skin,
  ring: Ring | undefined,
  corners: (center: number, i: number) => number[],
  segments: number,
): void {
  if (!ring) return;
  const [y, , , , z = 0] = ring;
  const center = skin.position.length / 3;
  skin.position.push(0, y, z);
  skin.uv.push(0.5, y);
  for (let i = 0; i < segments; i++) skin.index.push(...corners(center, i));
}

/** The same rings for a stouter figure. */
export const widen = (rings: readonly Ring[], width: number, front: number, back: number): Ring[] =>
  rings.map(([y, halfWidth, ahead, behind, z]) => [y, halfWidth * width, ahead * front, behind * back, z]);
