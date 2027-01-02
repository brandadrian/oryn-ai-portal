// Saloon car and small car: the length factor makes the own car and the small cars related but different
import type * as T from 'three';
import type { VehicleType } from '../../domain/traffic/vehicle';
import { createBodywork, type Bodywork, type ProfilePoint } from './bodywork';

export const GLASS = 0x18242c;
export const DARK = 0x1d2022;
export const LAMP = 0xfff6dc;
export const TAIL = 0xd01a12;
export const AMBER = 0xff9a2a;

type CarType = Pick<VehicleType, 'hl' | 'hw' | 'hgt' | 'wb' | 'key'>;

interface Shape {
  hl: number;
  hw: number;
  isSmall: boolean;
  top: number;
  belt: number;
  /** Front and back of the glass house at the belt (0) and at the roof (1) */
  front0: number;
  front1: number;
  back0: number;
  back1: number;
  /** Half width at the roof */
  roof: number;
  middle: number;
}

function shapeOf(type: CarType): Shape {
  const isSmall = type.key === 'klein';
  const { hl, hw } = type;
  const nose = isSmall ? 0.55 : 0.98;
  const tail = isSmall ? 0 : 0.42;
  const front0 = -hl + nose + 0.3;
  const front1 = front0 + (isSmall ? 0.68 : 0.82);
  const back1 = hl - 0.42 - tail * 1.15;
  return {
    hl,
    hw,
    isSmall,
    top: type.hgt,
    belt: isSmall ? 0.97 : 0.9,
    front0,
    front1,
    back0: hl - 0.1 - tail * 0.7,
    back1,
    roof: hw - 0.27,
    middle: (front1 + back1) / 2 + 0.05,
  };
}

function addHulls(b: Bodywork, s: Shape, paint: T.ColorRepresentation, wb: number): void {
  const { hl, hw: w, belt, top, roof: r } = s;
  const n = w - 0.07;
  const nose = s.isSmall ? 0.55 : 0.98;
  const tail = s.isSmall ? 0 : 0.42;
  const ax = wb / 2;
  b.hull(paint, [
    [-hl + 0.1, 0.26, n],
    [-hl, 0.42, n - 0.02],
    [-hl + 0.02, 0.62, n],
    [-hl + 0.2, 0.76, n],
    [-hl + nose + 0.25, belt - 0.05, w],
    [-hl + nose + 0.5, belt, w],
    [hl - 0.3 - tail, belt + 0.02, w],
    [hl - 0.08, belt - 0.03, n],
    [hl, 0.66, n],
    [hl - 0.03, 0.4, n],
    [hl - 0.12, 0.26, n],
  ]);
  b.hull(DARK, [
    [-ax - 0.2, 0.2, w - 0.1],
    [-ax - 0.2, 0.34, w + 0.012],
    [ax + 0.2, 0.34, w + 0.012],
    [ax + 0.2, 0.2, w - 0.1],
  ]);
  b.hull(GLASS, [
    [s.front0, belt - 0.02, w - 0.06],
    [s.front1, top - 0.09, r],
    [s.back1, top - 0.09, r],
    [s.back0, belt, w - 0.08],
  ]);
  b.hull(paint, [
    [s.front1 - 0.1, top - 0.13, r + 0.02],
    [s.front1 + 0.05, top - 0.03, r],
    [(s.front1 + s.back1) / 2, top, r - 0.05],
    [s.back1 - 0.05, top - 0.03, r],
    [s.back1 + 0.1, top - 0.13, r + 0.02],
  ]);
}

/** Pillars between the windows, seen from the side and from the front and back */
function addPillars(b: Bodywork, s: Shape, paint: T.ColorRepresentation): void {
  const { belt, top, hw: w, roof: r, front0, front1, back0, back1, middle } = s;
  const post = (from: ProfilePoint, to: ProfilePoint, depth: number) => {
    b.side(paint, [
      [from[0], from[1], from[2] + 0.015],
      [from[0] + depth, from[1], from[2] + 0.015],
      [to[0] + depth, to[1], to[2] + 0.015],
      [to[0], to[1], to[2] + 0.015],
    ]);
  };
  post([front0, belt - 0.02, w - 0.06], [front1, top - 0.09, r], 0.09);
  post([back0 - 0.14, belt - 0.02, w - 0.08], [back1 - 0.12, top - 0.09, r], 0.14);
  post([middle - 0.06, belt - 0.02, w - 0.065], [middle, top - 0.09, r], 0.08);
  for (const side of [-1, 1]) {
    b.flat(
      paint,
      [side * (w - 0.05), belt - 0.02, front0],
      [side * (w - 0.14), belt - 0.02, front0 - 0.01],
      [side * (r - 0.08), top - 0.09, front1 - 0.01],
      [side * (r + 0.015), top - 0.09, front1],
    );
    b.flat(
      paint,
      [side * (w - 0.07), belt, back0],
      [side * (w - 0.17), belt, back0 + 0.01],
      [side * (r - 0.1), top - 0.09, back1 + 0.01],
      [side * (r + 0.015), top - 0.09, back1],
    );
  }
}

/** Door gaps, handles, lights, mirrors and number plates */
function addDetails(b: Bodywork, s: Shape): void {
  const { hl, hw, belt, isSmall: small, front0, back0, middle } = s;
  const w = hw;
  for (const z of [front0 + 0.28, middle, ...(small ? [] : [back0 - 0.35])])
    b.side(0x000000, [
      [z, 0.42, w + 0.004],
      [z + 0.018, 0.42, w + 0.004],
      [z + 0.018, belt - 0.02, w + 0.004],
      [z, belt - 0.02, w + 0.004],
    ]);
  b.pair(DARK, [w, belt - 0.13, middle - 0.18], [0.03, 0.035, 0.16]);
  if (!small) b.pair(DARK, [w, belt - 0.13, back0 - 0.5], [0.03, 0.035, 0.16]);
  b.block(DARK, [0, 0.48, -hl], [1.02, 0.17, 0.05]);
  b.block(0x0b0c0d, [0, 0.3, -hl + 0.04], [1.3, 0.1, 0.08]);
  b.pair(LAMP, [hw - 0.3, 0.65, -hl + 0.07], [small ? 0.3 : 0.4, small ? 0.19 : 0.13, 0.1]);
  b.pair(AMBER, [hw - 0.1, 0.63, -hl + 0.1], [0.07, 0.09, 0.12]);
  if (small) b.pair(TAIL, [hw - 0.17, 0.8, hl - 0.06], [0.16, 0.32, 0.1]);
  else {
    b.block(TAIL, [0, 0.74, hl - 0.02], [hw * 2 - 0.3, 0.07, 0.05]);
    b.pair(TAIL, [hw - 0.3, 0.72, hl - 0.03], [0.42, 0.14, 0.09]);
  }
  b.plate(0.52, hl + 0.012, true);
  b.plate(0.37, -hl - 0.012);
  b.block(DARK, [0, 0.33, hl - 0.02], [1.25, 0.14, 0.08]);
  b.pair(DARK, [w + 0.09, belt + 0.1, front0 + 0.42], [0.2, 0.13, 0.11]);
}

/** `number` chooses the number plate. */
export function createCarBody(
  type: CarType,
  paint: T.ColorRepresentation,
  number?: number,
): T.BufferGeometry {
  const b = createBodywork(number);
  const shape = shapeOf(type);
  addHulls(b, shape, paint, type.wb);
  addPillars(b, shape, paint);
  addDetails(b, shape);
  b.wheels(type.hw, shape.isSmall ? 0.3 : 0.33, [-type.wb / 2, type.wb / 2]);
  return b.finish();
}
