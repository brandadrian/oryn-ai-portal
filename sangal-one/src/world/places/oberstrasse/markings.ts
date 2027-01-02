// Lanes, crossings, parking spaces and hedges of the Oberstrasse, as flat shapes just above the ground
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  ShapeUtils,
  Vector2,
} from 'three';
import type { OberstrasseContent } from '../../../content/schemas/oberstrasse';

type Place = readonly [x: number, z: number];

/** Metres above the ground: over the asphalt (0.06) and over the blades of short grass (0.1) */
const LIFT = { paved: 0.12, paint: 0.13 };
const COLORS = { white: '#e9e6dc', yellow: '#e0b52c', asphalt: '#6a6865', hedge: '#3d5c2a' };
const PIECE_M = 1.5;
const ARROW_M = 4;

/** Collects flat shapes by their colour. Only those whose middle passes `isHere` are kept. */
class Shapes {
  readonly corners = new Map<string, number[]>();

  constructor(
    readonly heightAt: (x: number, z: number) => number,
    readonly isHere: (x: number, z: number) => boolean,
  ) {}

  /** An outline without dents, corners anticlockwise or clockwise */
  add(color: string, outline: readonly Place[], lift = LIFT.paint): void {
    const sum = (axis: 0 | 1) => outline.reduce((total, place) => total + place[axis], 0);
    if (!this.isHere(sum(0) / outline.length, sum(1) / outline.length)) return;
    let list = this.corners.get(color);
    if (!list) this.corners.set(color, (list = []));
    const points = outline.map(([x, z]) => new Vector2(x, z));
    for (const face of ShapeUtils.triangulateShape(points, [])) {
      const [first, second, third] = face.map((i) => points[i] ?? new Vector2());
      if (!first || !second || !third) continue;
      // Faces look up: in x and z that is the clockwise order
      const turn = (second.y - first.y) * (third.x - first.x) - (second.x - first.x) * (third.y - first.y);
      const corners = turn > 0 ? [first, second, third] : [first, third, second];
      for (const { x, y } of corners) list.push(x, this.heightAt(x, y) + lift, y);
    }
  }

  /** A triangle, halved until it is small enough to follow the ground */
  ground(color: string, first: Place, second: Place, third: Place, lift: number): void {
    const corners = [first, second, third] as const;
    const edges = corners.map((from, i) => {
      const to = corners[(i + 1) % 3] ?? from;
      return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
    });
    const [longest] = edges.toSorted((one, other) => other.length - one.length);
    const opposite = corners.find((corner) => corner !== longest?.from && corner !== longest?.to);
    if (!longest || !opposite || longest.length <= 2 * PIECE_M) {
      this.add(color, corners, lift);
      return;
    }
    const { from, to } = longest;
    const middle: Place = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    this.ground(color, from, middle, opposite, lift);
    this.ground(color, middle, to, opposite, lift);
  }

  /** A large outline that follows the ground */
  area(color: string, outline: readonly Place[], lift: number): void {
    const points = outline.map(([x, z]) => new Vector2(x, z));
    for (const face of ShapeUtils.triangulateShape(points, [])) {
      const [first, second, third] = face.map((i) => outline[i]);
      if (first && second && third) this.ground(color, first, second, third, lift);
    }
  }

  /** A line of a width, cut into short pieces that follow the ground */
  line(color: string, [ax, az]: Place, [bx, bz]: Place, width: number, lift?: number): void {
    const length = Math.hypot(bx - ax, bz - az);
    const pieces = Math.ceil(length / PIECE_M);
    const [nx, nz] = [(-(bz - az) / length) * (width / 2), ((bx - ax) / length) * (width / 2)];
    for (let i = 0; i < pieces; i++) {
      const at = (share: number): Place => [ax + (bx - ax) * share, az + (bz - az) * share];
      const [from, to] = [at(i / pieces), at((i + 1) / pieces)];
      this.add(
        color,
        [
          [from[0] + nx, from[1] + nz],
          [to[0] + nx, to[1] + nz],
          [to[0] - nx, to[1] - nz],
          [from[0] - nx, from[1] - nz],
        ],
        lift,
      );
    }
  }

  meshes(): Group {
    const group = new Group();
    for (const [color, list] of this.corners) {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(list), 3));
      geometry.computeVertexNormals();
      const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 0.9 }));
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

/** Place and direction at a distance along a line, the offset goes to the left of the way to its end */
export function alongRoad(road: readonly Place[], along: number, offset: number) {
  let rest = along;
  for (let i = 1; i < road.length; i++) {
    const [ax, az] = road[i - 1] ?? [0, 0];
    const [bx, bz] = road[i] ?? [0, 0];
    const length = Math.hypot(bx - ax, bz - az);
    if (rest <= length || i === road.length - 1) {
      const [dx, dz] = [(bx - ax) / length, (bz - az) / length];
      const at: Place = [ax + dx * rest + dz * offset, az + dz * rest - dx * offset];
      return { at, forward: [dx, dz] as Place };
    }
    rest -= length;
  }
  throw new Error('A road needs two places');
}

function drawLanes(shapes: Shapes, { road, lanes, arrows }: OberstrasseContent): void {
  for (const { offset, from, to, dash } of lanes) {
    const [paint, gap] = dash ?? [PIECE_M, 0];
    for (let along = from; along < to; along += paint + gap)
      shapes.line(
        COLORS.white,
        alongRoad(road, along, offset).at,
        alongRoad(road, Math.min(along + paint, to), offset).at,
        0.14,
      );
  }
  for (const { along, offset, towards } of arrows) {
    const { at, forward } = alongRoad(road, along, offset);
    const sign = towards === 'end' ? 1 : -1;
    const [dx, dz] = [forward[0] * sign, forward[1] * sign];
    const point = (ahead: number, aside: number): Place => [
      at[0] + dx * ahead - dz * aside,
      at[1] + dz * ahead + dx * aside,
    ];
    shapes.line(COLORS.white, point(0, 0), point(ARROW_M * 0.6, 0), 0.16);
    shapes.add(COLORS.white, [point(ARROW_M * 0.6, -0.45), point(ARROW_M, 0), point(ARROW_M * 0.6, 0.45)]);
  }
}

function drawAcross(shapes: Shapes, { zebras, stops, giveWays }: OberstrasseContent): void {
  for (const [from, to] of zebras) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [ux, uz] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    // Yellow stripes along the street, side by side across it
    for (let across = 0.25; across < length; across += 1) {
      const [x, z] = [from[0] + ux * across, from[1] + uz * across];
      shapes.line(COLORS.yellow, [x - uz * 1.75, z + ux * 1.75], [x + uz * 1.75, z - ux * 1.75], 0.5);
    }
  }
  for (const [from, to] of stops) shapes.line(COLORS.white, from, to, 0.5);
  for (const [from, to] of giveWays) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [ux, uz] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    for (let along = 0.3; along < length; along += 0.9) {
      const [x, z] = [from[0] + ux * along, from[1] + uz * along];
      shapes.add(COLORS.white, [
        [x - ux * 0.25, z - uz * 0.25],
        [x + ux * 0.25, z + uz * 0.25],
        [x - uz * 0.6, z + ux * 0.6],
      ]);
    }
  }
}

/** Everything of the content whose place passes `isHere`, so that each tile draws its own part */
export function drawOberstrasse(
  content: OberstrasseContent,
  heightAt: (x: number, z: number) => number,
  isHere: (x: number, z: number) => boolean,
): Group {
  const shapes = new Shapes(heightAt, isHere);
  for (const outline of content.paved) shapes.area(COLORS.asphalt, outline, LIFT.paved);
  for (const [from, to] of content.bays) shapes.line(COLORS.yellow, from, to, 0.12);
  drawLanes(shapes, content);
  drawAcross(shapes, content);
  return shapes.meshes();
}
