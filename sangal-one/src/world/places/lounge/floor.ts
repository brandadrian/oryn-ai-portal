import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2, type Material } from 'three';
import { addMesh } from '../../rendering/meshes';
import type { LoungeSite } from './site';

const FLOOR_PICTURE_M = 2.6;
const ROADWAY_HALF_M = 3.3;
const EDGE_HALF_M = 0.1;
const EDGE_OUT_M = 3.4;

const flat = (outline: readonly (readonly [number, number])[]): number[] => outline.flat();

/** Lays the floor onto the ground */
function drawFlat(
  { group, surroundings }: LoungeSite,
  ring: readonly number[],
  material: Material,
  height: number,
): void {
  const points: Vector2[] = [];
  for (let i = 0; i < ring.length; i += 2) points.push(new Vector2(ring[i], ring[i + 1]));
  const [positions, uvs]: [number[], number[]] = [[], []];
  for (const triangle of ShapeUtils.triangulateShape(points, []))
    for (const index of ShapeUtils.isClockWise(triangle.map((corner) => points[corner] ?? new Vector2()))
      ? triangle
      : [...triangle].reverse()) {
      const point = points[index] ?? new Vector2();
      positions.push(point.x, height, point.y);
      uvs.push(point.x / FLOOR_PICTURE_M, point.y / FLOOR_PICTURE_M);
    }
  const [draped, pictures] = surroundings.drape(positions, uvs, true);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(draped, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(pictures, 2));
  geometry.computeVertexNormals();
  addMesh(group, geometry, material).castShadow = false;
}

/** Band of this half width around a middle line, moved to the side by `shift` */
function band(middle: readonly number[], half: number, shift = 0): number[] {
  const [left, right]: [number[], number[]] = [[], []];
  const count = middle.length / 2;
  for (let i = 0; i < count; i++) {
    const [before, after] = [Math.max(0, i - 1), Math.min(count - 1, i + 1)];
    const dx = (middle[after * 2] ?? 0) - (middle[before * 2] ?? 0);
    const dz = (middle[after * 2 + 1] ?? 0) - (middle[before * 2 + 1] ?? 0);
    const length = Math.hypot(dx, dz);
    const [x, z] = [middle[i * 2] ?? 0, middle[i * 2 + 1] ?? 0];
    left.push(x - (dz / length) * (shift + half), z + (dx / length) * (shift + half));
    right.unshift(x - (dz / length) * (shift - half), z + (dx / length) * (shift - half));
  }
  const pairs: [number, number][] = [];
  for (let i = 0; i < right.length; i += 2) pairs.unshift([right[i] ?? 0, right[i + 1] ?? 0]);
  return [...left, ...pairs.reverse().flat()];
}

/** A picture lying on the ground */
function paintOnGround(
  site: LoungeSite,
  material: Material,
  [x, z, width, height, turn]: readonly [number, number, number, number, number],
): void {
  const corner = (along: number, across: number): [number, number, number] => {
    const [cornerX, cornerZ] = [
      x + along * Math.cos(turn) + across * Math.sin(turn),
      z + along * Math.sin(turn) - across * Math.cos(turn),
    ];
    return [cornerX, site.tools.groundAt(cornerX, cornerZ) + 0.1, cornerZ];
  };
  site.batch.quad(
    material,
    [
      corner(-width / 2, -height / 2),
      corner(width / 2, -height / 2),
      corner(width / 2, height / 2),
      corner(-width / 2, height / 2),
    ],
    1,
    1,
  );
}

export interface FloorPictures {
  bicycle: Material;
  car: Material;
  yellow: Material;
  stoneBand: Material;
}

/** Red floor over squares and streets, lines and painted signs */
export function drawFloor(site: LoungeSite, pictures: FloorPictures): void {
  const { place, surfaces } = site;
  for (const ring of [place.square, place.yard, place.garden, ...place.extraFloors])
    drawFlat(site, flat(ring), surfaces.floor, 0.012);
  const roadway = flat(place.roadway);
  drawFlat(site, band(roadway, ROADWAY_HALF_M), surfaces.roadway, 0.03);
  for (const side of [-EDGE_OUT_M, EDGE_OUT_M])
    drawFlat(site, band(roadway, EDGE_HALF_M, side), pictures.stoneBand, 0.035);
  for (const { sign, at, size, turn } of place.markings)
    paintOnGround(site, sign === 'car' ? pictures.car : pictures.bicycle, [
      at[0],
      at[1],
      size[0],
      size[1],
      turn,
    ]);
  const { at, step, spacing, count, size, turn } = place.crossing;
  for (let i = 0; i < count; i++) {
    const along = (i - (count - 1) / 2) * spacing;
    paintOnGround(site, pictures.yellow, [
      at[0] + along * step[0],
      at[1] + along * step[1],
      size[0],
      size[1],
      turn,
    ]);
  }
}
