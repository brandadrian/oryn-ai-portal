// Saloon car and small car: the length factor makes the own car and the small cars related but different
import type * as THREE from 'three';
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

function addHulls(other: Bodywork, side: Shape, paint: THREE.ColorRepresentation, wb: number): void {
  const { hl, hw: width, belt, top, roof: radius } = side;
  const count = width - 0.07;
  const nose = side.isSmall ? 0.55 : 0.98;
  const tail = side.isSmall ? 0 : 0.42;
  const ax = wb / 2;
  other.hull(paint, [
    [-hl + 0.1, 0.26, count],
    [-hl, 0.42, count - 0.02],
    [-hl + 0.02, 0.62, count],
    [-hl + 0.2, 0.76, count],
    [-hl + nose + 0.25, belt - 0.05, width],
    [-hl + nose + 0.5, belt, width],
    [hl - 0.3 - tail, belt + 0.02, width],
    [hl - 0.08, belt - 0.03, count],
    [hl, 0.66, count],
    [hl - 0.03, 0.4, count],
    [hl - 0.12, 0.26, count],
  ]);
  other.hull(DARK, [
    [-ax - 0.2, 0.2, width - 0.1],
    [-ax - 0.2, 0.34, width + 0.012],
    [ax + 0.2, 0.34, width + 0.012],
    [ax + 0.2, 0.2, width - 0.1],
  ]);
  other.hull(GLASS, [
    [side.front0, belt - 0.02, width - 0.06],
    [side.front1, top - 0.09, radius],
    [side.back1, top - 0.09, radius],
    [side.back0, belt, width - 0.08],
  ]);
  other.hull(paint, [
    [side.front1 - 0.1, top - 0.13, radius + 0.02],
    [side.front1 + 0.05, top - 0.03, radius],
    [(side.front1 + side.back1) / 2, top, radius - 0.05],
    [side.back1 - 0.05, top - 0.03, radius],
    [side.back1 + 0.1, top - 0.13, radius + 0.02],
  ]);
}

/** Pillars between the windows, seen from the side and from the front and back */
function addPillars(other: Bodywork, sideS: Shape, paint: THREE.ColorRepresentation): void {
  const { belt, top, hw: width, roof: radius, front0, front1, back0, back1, middle } = sideS;
  const post = (from: ProfilePoint, to: ProfilePoint, depth: number) => {
    other.side(paint, [
      [from[0], from[1], from[2] + 0.015],
      [from[0] + depth, from[1], from[2] + 0.015],
      [to[0] + depth, to[1], to[2] + 0.015],
      [to[0], to[1], to[2] + 0.015],
    ]);
  };
  post([front0, belt - 0.02, width - 0.06], [front1, top - 0.09, radius], 0.09);
  post([back0 - 0.14, belt - 0.02, width - 0.08], [back1 - 0.12, top - 0.09, radius], 0.14);
  post([middle - 0.06, belt - 0.02, width - 0.065], [middle, top - 0.09, radius], 0.08);
  for (const side of [-1, 1]) {
    other.flat(
      paint,
      [side * (width - 0.05), belt - 0.02, front0],
      [side * (width - 0.14), belt - 0.02, front0 - 0.01],
      [side * (radius - 0.08), top - 0.09, front1 - 0.01],
      [side * (radius + 0.015), top - 0.09, front1],
    );
    other.flat(
      paint,
      [side * (width - 0.07), belt, back0],
      [side * (width - 0.17), belt, back0 + 0.01],
      [side * (radius - 0.1), top - 0.09, back1 + 0.01],
      [side * (radius + 0.015), top - 0.09, back1],
    );
  }
}

/** Door gaps, handles, lights, mirrors and number plates */
function addDetails(other: Bodywork, sideS: Shape): void {
  const { hl, hw, belt, isSmall: small, front0, back0, middle } = sideS;
  const width = hw;
  for (const z of [front0 + 0.28, middle, ...(small ? [] : [back0 - 0.35])])
    other.side(0x000000, [
      [z, 0.42, width + 0.004],
      [z + 0.018, 0.42, width + 0.004],
      [z + 0.018, belt - 0.02, width + 0.004],
      [z, belt - 0.02, width + 0.004],
    ]);
  other.pair(DARK, [width, belt - 0.13, middle - 0.18], [0.03, 0.035, 0.16]);
  if (!small) other.pair(DARK, [width, belt - 0.13, back0 - 0.5], [0.03, 0.035, 0.16]);
  other.block(DARK, [0, 0.48, -hl], [1.02, 0.17, 0.05]);
  other.block(0x0b0c0d, [0, 0.3, -hl + 0.04], [1.3, 0.1, 0.08]);
  other.pair(LAMP, [hw - 0.3, 0.65, -hl + 0.07], [small ? 0.3 : 0.4, small ? 0.19 : 0.13, 0.1]);
  other.pair(AMBER, [hw - 0.1, 0.63, -hl + 0.1], [0.07, 0.09, 0.12]);
  if (small) other.pair(TAIL, [hw - 0.17, 0.8, hl - 0.06], [0.16, 0.32, 0.1]);
  else {
    other.block(TAIL, [0, 0.74, hl - 0.02], [hw * 2 - 0.3, 0.07, 0.05]);
    other.pair(TAIL, [hw - 0.3, 0.72, hl - 0.03], [0.42, 0.14, 0.09]);
  }
  other.plate(0.52, hl + 0.012, true);
  other.plate(0.37, -hl - 0.012);
  other.block(DARK, [0, 0.33, hl - 0.02], [1.25, 0.14, 0.08]);
  other.pair(DARK, [width + 0.09, belt + 0.1, front0 + 0.42], [0.2, 0.13, 0.11]);
}

/** `number` chooses the number plate. */
export function createCarBody(
  type: CarType,
  paint: THREE.ColorRepresentation,
  number?: number,
): THREE.BufferGeometry {
  const other = createBodywork(number);
  const shape = shapeOf(type);
  addHulls(other, shape, paint, type.wb);
  addPillars(other, shape, paint);
  addDetails(other, shape);
  other.wheels(type.hw, shape.isSmall ? 0.3 : 0.33, [-type.wb / 2, type.wb / 2]);
  return other.finish();
}
