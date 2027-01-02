// Edge of a pond: a wall or a low edge of earth. It follows the measured outline and is open where the tile ends
import type { MeshStandardMaterial } from 'three';
import type { WatersContent } from '../../../content/schemas/waters';
import type { GroundPoint } from '../../../domain/city/old-town-area';
import { boundsOf, signedAreaOf } from '../../../domain/city/ring';
import type { WaterArea } from '../../../domain/city/water';
import type { Position } from '../../../shared/geometry';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { addMesh, createGeometry } from '../../rendering/meshes';
import type { TileView } from '../district/tile-view';

export interface ShoreMaterials {
  stone: MeshStandardMaterial;
  earth: MeshStandardMaterial;
}

interface EdgeLook {
  width: number;
  /** Lowest and highest top above the water, and how far it stands out of the ground */
  lowest: number;
  highest: number;
  above: number;
}

const STONE: EdgeLook = { width: 0.5, lowest: 0.24, highest: 0.5, above: 0.1 };
const EARTH: EdgeLook = { width: 0.3, lowest: 0.08, highest: 0.9, above: 0.03 };
const AT_TILE_EDGE_M = 0.06;
const EARTH_COLORS = ['#7d8a4a55', '#4d482f66', '#8d846044'];

function paintStone(fill: Fill, random: Random): void {
  fill(0, 0, 256, 128, '#a5a197');
  for (let i = 0; i < 26; i++) {
    const [x, y, width, height] = [random() * 256, random() * 128, 20 + random() * 50, 6 + random() * 24];
    fill(x, y, width, height, random() < 0.5 ? '#8b877d40' : '#bab6ab40');
  }
  for (const x of [0, 128]) fill(x, 0, 2, 128, '#5f5b5266');
  for (let i = 0; i < 22; i++) {
    const [x, y] = [random() * 256, 60 + random() * 68];
    fill(x, y, 20 + random() * 50, 3 + random() * 12, '#56583f30');
  }
}

function paintEarth(fill: Fill, random: Random): void {
  fill(0, 0, 128, 128, '#6b6a45');
  for (let i = 0; i < 80; i++) {
    const [x, y] = [random() * 128, random() * 128];
    fill(x, y, 4 + random() * 14, 2 + random() * 6, EARTH_COLORS[i % 3] ?? '#6b6a45');
  }
}

export const createShoreMaterials = (random: Random): ShoreMaterials => ({
  stone: createSurface(
    paintTexture(256, 128, (context, fill) => {
      paintStone(fill, random);
      addGrain(context, 26, random);
    }),
    0xdedad0,
  ),
  earth: createSurface(
    paintTexture(128, 128, (context, fill) => {
      paintEarth(fill, random);
      addGrain(context, 40, random);
    }),
  ),
});

interface EdgeCorner {
  at: GroundPoint;
  /** Direction away from the water */
  out: GroundPoint;
  top: number;
}

/** Was the outline cut off here because the tile ends? */
function createCutTest(tile: TileView, size: number): (from: GroundPoint, to: GroundPoint) => boolean {
  const half = size / 2;
  const isNear = (value: number, line: number) => Math.abs(value - line) < AT_TILE_EDGE_M;
  return ([fromX, fromZ], [toX, toZ]) =>
    [tile.cx - half, tile.cx + half].some((line) => isNear(fromX, line) && isNear(toX, line)) ||
    [tile.cz - half, tile.cz + half].some((line) => isNear(fromZ, line) && isNear(toZ, line));
}

/** Direction across one side with length 1 */
function acrossSide([fromX, fromZ]: GroundPoint, [toX, toZ]: GroundPoint): GroundPoint {
  const [x, z] = [toZ - fromZ, fromX - toX];
  const length = Math.hypot(x, z) || 1;
  return [x / length, z / length];
}

/** Directions away from the water. At the end of a tile only the remaining side counts. */
function findDirections(
  outer: WaterArea['outer'],
  isCut: (from: GroundPoint, to: GroundPoint) => boolean,
): GroundPoint[] {
  const sign = signedAreaOf(outer) > 0 ? 1 : -1;
  return outer.map((corner, i) => {
    const before = outer.at(i - 1) ?? corner;
    const after = outer[(i + 1) % outer.length] ?? corner;
    let first = acrossSide(before, corner);
    let second = acrossSide(corner, after);
    if (isCut(before, corner)) first = second;
    if (isCut(corner, after)) second = first;
    const [x, z] = [first[0] + second[0], first[1] + second[1]];
    const length = Math.hypot(x, z) || 1;
    return [(x / length) * sign, (z / length) * sign];
  });
}

const placeOf = ({ at, out }: EdgeCorner, distance: number, height: number): Position => [
  at[0] + out[0] * distance,
  height,
  at[1] + out[1] * distance,
];

type Band = [lower: [Position, Position], upper: [Position, Position], from: number, to: number];

/** Inner side, top and outer side. `from` and `to` are heights in the picture. */
function bandsBetween(start: EdgeCorner, end: EdgeCorner, level: number, { width }: EdgeLook): Band[] {
  const along = (distance: number, height: (corner: EdgeCorner) => number): [Position, Position] => [
    placeOf(start, distance, height(start)),
    placeOf(end, distance, height(end)),
  ];
  const topOf = ({ top }: EdgeCorner) => top;
  const inner = along(-0.1, topOf);
  const outer = along(width, topOf);
  const bands: Band[] = [
    [along(-0.14, () => level - 0.9), inner, 0, 0.55],
    [inner, outer, 0.55, 0.9],
  ];
  // Deep enough to close the gap where the ground outside lies lower than the water
  bands.push([outer, along(width + 0.02, ({ top }) => top - 1.3), 0.9, 1]);
  return bands;
}

interface EdgeOptions {
  materials: ShoreMaterials;
  content: WatersContent;
  tileSize: number;
  heightAt: (x: number, z: number) => number;
}

export function addShoreEdge(tile: TileView, { outer, level }: WaterArea, options: EdgeOptions): void {
  const { materials, content, heightAt } = options;
  const { maxX } = boundsOf(outer);
  const isStone = content.stoneShores.some(
    (shore) => Math.abs(maxX - shore.east) < shore.reach && Math.abs(level - shore.level) < 1.5,
  );
  const look = isStone ? STONE : EARTH;
  const isCut = createCutTest(tile, options.tileSize);
  const directions = findDirections(outer, isCut);
  const corners = outer.map((at, i): EdgeCorner => {
    const out = directions[i] ?? [0, 0];
    const ground = heightAt(at[0] + out[0] * look.width * 1.4, at[1] + out[1] * look.width * 1.4);
    const top = Math.min(level + look.highest, Math.max(level + look.lowest, ground + look.above));
    return { at, out, top };
  });
  const isLeftOut = (from: GroundPoint, to: GroundPoint) =>
    content.withoutShore.some(
      ([x, z, radius]) => Math.hypot((from[0] + to[0]) / 2 - x, (from[1] + to[1]) / 2 - z) < radius,
    );
  const position: number[] = [];
  const uv: number[] = [];
  let walked = 0;
  for (const [i, start] of corners.entries()) {
    const end = corners[(i + 1) % corners.length] ?? start;
    const length = Math.hypot(start.at[0] - end.at[0], start.at[1] - end.at[1]);
    if (isCut(start.at, end.at) || length < 0.01 || isLeftOut(start.at, end.at)) continue;
    const [left, right] = [walked / 2, (walked + length) / 2];
    walked += length;
    for (const [lower, upper, from, to] of bandsBetween(start, end, level, look)) {
      position.push(...lower[0], ...lower[1], ...upper[1], ...lower[0], ...upper[1], ...upper[0]);
      uv.push(left, from, right, from, right, to, left, from, right, to, left, to);
    }
  }
  if (!position.length) return;
  const geometry = createGeometry({ position, uv });
  geometry.computeVertexNormals();
  const mesh = addMesh(tile.group, geometry, isStone ? materials.stone : materials.earth);
  mesh.castShadow = false;
  mesh.userData.water = true;
}
