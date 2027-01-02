import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  type Material,
} from 'three';
import type { Position } from '../../shared/geometry';
import {
  nearestIndex,
  trackAlong,
  trackBeside,
  trackSpot,
  TRACK_KIND,
  type Track,
} from '../../domain/transit/track';
import type { TunnelMouth } from '../../domain/transit/track-tiles';
import { Pen } from './pen';
import type { RailScene } from './rail-scene';

const CONCRETE = 0xb9b6ae;
const DARK_CONCRETE = 0x6d6c68;

/** The measures of a tunnel mouth: points of the track and widths and heights in metres */
interface MouthShape {
  front: number;
  back: number;
  into: 1 | -1;
  index: number;
  inner: number;
  outer: number;
  top: number;
  roof: number;
}

/** The two side walls, the inner walls and the wing walls */
function drawMouthSides(
  pen: Pen,
  at: (point: number, offset: number, height: number) => Position,
  shape: MouthShape,
): void {
  const { front, back, into, inner, outer, top, roof } = shape;
  pen.col(CONCRETE);
  for (const side of [-1, 1]) {
    pen.face(
      at(front, side * inner, -0.8),
      at(front, side * outer, -0.8),
      at(front, side * outer, roof),
      at(front, side * inner, roof),
    );
    pen.face(
      at(front, side * outer, -1.5),
      at(back, side * outer, -1.5),
      at(back, side * outer, roof),
      at(front, side * outer, roof),
    );
    pen
      .col(DARK_CONCRETE)
      .face(
        at(front, side * inner, -0.5),
        at(back, side * inner, -0.5),
        at(back, side * inner, top),
        at(front, side * inner, top),
      );
    pen.col(CONCRETE);
    // Wing walls
    const one = at(front, side * outer, -1);
    const two = at(front + into * 3, side * 9.5, -1);
    const three = at(front + into * 3, side * 9.5, 2.6);
    const four = at(front, side * outer, roof - 0.6);
    pen.col(0xa9a69e).face(one, two, three, four);
    pen.col(CONCRETE);
  }
}

/** Tunnel mouth: concrete frame in front of the slope, dark inside */
export function drawTunnelMouth(
  scene: RailScene,
  mouth: TunnelMouth,
  pen: Pen,
  group: Group,
  night: Material,
): void {
  const east = scene.tracks[0];
  if (!east) return;
  const [index, into] = mouth;
  const shape: MouthShape = {
    front: index - into * 7,
    back: index + into * 9,
    into,
    index,
    inner: 2.35,
    outer: 3.5,
    top: 6.3,
    roof: 7.5,
  };
  const { front, back, inner, outer, top, roof } = shape;
  const at = (point: number, offset: number, height: number): Position =>
    trackBeside(east, point, offset, height);
  drawMouthSides(pen, at, shape);
  pen.face(at(front, -inner, top), at(front, inner, top), at(front, inner, roof), at(front, -inner, roof));
  pen.face(at(front, -outer, roof), at(front, outer, roof), at(back, outer, roof), at(back, -outer, roof));
  pen
    .col(DARK_CONCRETE)
    .face(at(front, -inner, top), at(front, inner, top), at(back, inner, top), at(back, -inner, top));
  const middle = index - into * 5;
  const corners = [
    at(middle, -inner, -0.6),
    at(middle, inner, -0.6),
    at(middle, inner, top),
    at(middle, -inner, top),
  ];
  if (into < 0) corners.reverse();
  const [first = [0, 0, 0], second = [0, 0, 0], third = [0, 0, 0], fourth = [0, 0, 0]] = corners;
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([...first, ...second, ...third, ...first, ...third, ...fourth], 3),
  );
  const dark = new Mesh(geometry, night);
  dark.userData.mouth = true;
  group.add(dark);
}

/** Where the crossing sign of a track stands, or null if something solid is there */
function crossingSpot(
  scene: RailScene,
  track: Track,
  index: number,
  isSecond: boolean,
  firstIndex: number,
): Position | null {
  const [east, west] = scene.tracks;
  if (!east || !west) return null;
  let spot = trackBeside(track, Math.max(1, index - 4), 2.7);
  if (scene.single[0][firstIndex] && isSecond) spot = trackBeside(east, firstIndex + 4, -2.7);
  return scene.world.isDistrictSolid(spot[0], spot[2]) ? null : spot;
}

/** Level crossing sign (St Andrew's cross) at a crossing of a road with the track */
export function drawCrossing(
  scene: RailScene,
  place: { x: number; z: number },
  pen: Pen,
  mast: (x: number, z: number) => void,
): void {
  const [east, west] = scene.tracks;
  if (!east || !west) return;
  const i = nearestIndex(east, place);
  if (
    east.kind[i] !== TRACK_KIND.roadbed ||
    Math.hypot((east.x[i] ?? 0) - place.x, (east.z[i] ?? 0) - place.z) > 4
  )
    return;
  const j = scene.twin[i] ?? 0;
  for (const [track, index] of [
    [east, i],
    [west, j],
  ] as const) {
    const spot = crossingSpot(scene, track, index, track === west, i);
    if (!spot) continue;
    drawCrossSign(pen, trackAlong(track, index), spot, (track.y[index] ?? 0) - 0.3);
    mast(spot[0], spot[2]);
  }
}

function drawCrossSign(pen: Pen, direction: [number, number], spot: Position, y: number): void {
  const [dx, dz] = direction;
  pen.col(0x8b9294).beam([spot[0], y, spot[2]], [spot[0], y + 2.7, spot[2]], 0.08);
  for (const tilt of [-1, 1]) {
    pen
      .col(0xf3f2ee)
      .beam(
        [spot[0] - dx * 0.5, y + 2.45 - tilt * 0.28, spot[2] - dz * 0.5],
        [spot[0] + dx * 0.5, y + 2.45 + tilt * 0.28, spot[2] + dz * 0.5],
        0.05,
        0.15,
      );
    for (const shift of [-0.42, 0.42])
      pen
        .col(0xd8232a)
        .beam(
          [
            spot[0] + dx * (shift - 0.09),
            y + 2.45 + tilt * 0.56 * (shift - 0.09),
            spot[2] + dz * (shift - 0.09),
          ],
          [
            spot[0] + dx * (shift + 0.09),
            y + 2.45 + tilt * 0.56 * (shift + 0.09),
            spot[2] + dz * (shift + 0.09),
          ],
          0.06,
          0.16,
        );
  }
}

/** Tube for the ride through the long tunnel, visible only then */
export function createTunnelTube(scene: RailScene): Group {
  const tube = new Group();
  tube.visible = false;
  const east = scene.tracks[0];
  const [first, second] = scene.mouths;
  if (!east || !first || !second) return tube;
  const pen = new Pen();
  const ring: [number, number][] = [[2.3, -0.14]];
  for (let step = 0; step <= 12; step++) {
    const angle = Math.PI * (-0.13 + (1.26 * step) / 12);
    ring.push([2.5 * Math.cos(angle), 2.6 + 2.9 * Math.sin(angle)]);
  }
  ring.push([-2.3, -0.14]);
  const from = first[0] - 4;
  const to = second[0] + 4;
  for (let i = from; i < to; i += 6) drawTubeSegment(pen, east, { ring, from: i, to: Math.min(to, i + 6) });
  pen.mesh(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }), tube);
  return tube;
}

function drawTubeSegment(
  pen: Pen,
  east: RailScene['tracks'][number],
  part: { ring: [number, number][]; from: number; to: number },
): void {
  const { ring, from: i, to: j } = part;
  const lit = Math.round(i / 6) % 4 === 0;
  const beside = (index: number, offset: number, height: number): Position =>
    trackBeside(east, index, offset, height);
  for (let index = 1; index < ring.length; index++) {
    const color =
      lit && (index === 5 || index === 10)
        ? 0xfff0c8
        : ([0x4a4b49, 0x555653][(i / 6 + Number(index > 7)) & 1] ?? 0);
    const [fromOffset, fromHeight] = ring[index - 1] ?? [0, 0];
    const [toOffset, toHeight] = ring[index] ?? [0, 0];
    pen
      .col(color)
      .face(
        beside(i, fromOffset, fromHeight),
        beside(i, toOffset, toHeight),
        beside(j, toOffset, toHeight),
        beside(j, fromOffset, fromHeight),
      );
  }
  pen
    .col(0x3a3835)
    .face(beside(i, -2.4, -0.14), beside(i, 2.4, -0.14), beside(j, 2.4, -0.14), beside(j, -2.4, -0.14));
  for (const side of [-0.53, 0.53])
    pen.col(0x9a9d9d).beam(beside(i, side, -0.05), beside(j, side, -0.05), 0.07, 0.1);
  const sideAt = (distance: number, offset: number): Position => {
    const spot = trackSpot(east, distance);
    const [dx, dz] = trackAlong(east, Math.min(east.count - 2, Math.round(distance)));
    return [spot[0] - dz * offset, spot[1] - 0.13, spot[2] + dx * offset];
  };
  for (let step = 0; step < 6; step += 1.2) {
    const distance = i + step;
    pen
      .col(0x5c5a55)
      .face(
        beside(Math.floor(distance), -1.1, -0.13),
        beside(Math.floor(distance), 1.1, -0.13),
        sideAt(distance + 0.3, 1.1),
        sideAt(distance + 0.3, -1.1),
      );
  }
}
