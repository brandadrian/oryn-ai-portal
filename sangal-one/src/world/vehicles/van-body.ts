// Delivery van with a high box, sliding door on the right and two back doors
import type * as THREE from 'three';
import type { VehicleType } from '../../domain/traffic/vehicle';
import { createBodywork, type Bodywork, type Corner } from './bodywork';
import { AMBER, DARK, GLASS, LAMP, TAIL } from './car-body';

type VanType = Pick<VehicleType, 'hl' | 'hw' | 'hgt' | 'wb'>;

function addHulls(
  other: Bodywork,
  { hl, hw: width, hgt: top }: VanType,
  paint: THREE.ColorRepresentation,
): void {
  const across = width - 0.1;
  other.hull(paint, [
    [-hl + 0.12, 0.3, width - 0.06],
    [-hl, 0.5, width - 0.07],
    [-hl + 0.02, 0.86, width - 0.05],
    [-hl + 0.22, 1.08, width - 0.02],
    [-hl + 0.62, 1.24, width],
    [-hl + 1.42, 2.22, across],
    [-hl + 1.75, top - 0.06, across - 0.03],
    [-hl + 2.3, top, across - 0.05],
    [hl - 0.25, top, across - 0.05],
    [hl - 0.05, top - 0.12, across],
    [hl, 1.1, width],
    [hl - 0.02, 0.42, width - 0.03],
    [hl - 0.1, 0.3, width - 0.06],
  ]);
  other.hull(DARK, [
    [-hl + 0.02, 0.24, width - 0.1],
    [-hl - 0.03, 0.5, width - 0.05],
    [-hl + 0.1, 0.56, width + 0.01],
    [hl - 0.05, 0.56, width + 0.01],
    [hl + 0.03, 0.5, width - 0.05],
    [hl, 0.24, width - 0.1],
  ]);
}

/** Windscreen, door windows, door gaps and back doors */
function addWindows(other: Bodywork, { hl, hw: width }: VanType): void {
  const across = width - 0.1;
  const next = (z: number, y: number, x: number): Corner => [x, y + 0.012, z - 0.02];
  other.flat(
    GLASS,
    next(-hl + 0.68, 1.3, -width + 0.14),
    next(-hl + 0.68, 1.3, width - 0.14),
    next(-hl + 1.4, 2.18, across - 0.1),
    next(-hl + 1.4, 2.18, -across + 0.1),
  );
  other.side(GLASS, [
    [-hl + 0.86, 1.3, width + 0.005],
    [-hl + 1.5, 2.06, across + 0.03],
    [-hl + 2.12, 2.06, across + 0.03],
    [-hl + 2.12, 1.3, width + 0.005],
  ]);
  other.side(0x000000, [
    [-hl + 2.2, 0.6, width + 0.006],
    [-hl + 2.22, 0.6, width + 0.006],
    [-hl + 2.22, 2.2, across + 0.012],
    [-hl + 2.2, 2.2, across + 0.012],
  ]);
  other.side(0x000000, [
    [-hl + 0.72, 0.6, width + 0.006],
    [-hl + 0.74, 0.6, width + 0.006],
    [-hl + 0.8, 1.3, width + 0.006],
    [-hl + 0.78, 1.3, width + 0.006],
  ]);
  other.side(
    0x000000,
    [
      [0.9, 0.6, width + 0.006],
      [0.92, 0.6, width + 0.006],
      [0.92, 2.2, across + 0.012],
      [0.9, 2.2, across + 0.012],
    ],
    1,
  );
  other.side(DARK, [
    [-hl + 2.25, 1.28, width + 0.012],
    [hl - 0.2, 1.28, width + 0.012],
    [hl - 0.2, 1.31, width + 0.012],
    [-hl + 2.25, 1.31, width + 0.012],
  ]);
  for (const sideS of [-1, 1])
    other.flat(
      GLASS,
      [sideS * 0.07, 1.4, hl + 0.005],
      [sideS * (width - 0.2), 1.4, hl + 0.005],
      [sideS * (width - 0.22), 2.06, hl - 0.025],
      [sideS * 0.07, 2.06, hl - 0.025],
    );
}

/** `number` chooses the number plate. */
export function createVanBody(
  type: VanType,
  paint: THREE.ColorRepresentation,
  number?: number,
): THREE.BufferGeometry {
  const other = createBodywork(number);
  const { hl, hw: width, wb } = type;
  addHulls(other, type, paint);
  addWindows(other, type);
  other.block(0x000000, [0, 1.3, hl - 0.005], [0.02, 1.6, 0.02]);
  other.block(DARK, [0, 0.84, -hl + 0.02], [1.05, 0.2, 0.06]);
  other.pair(LAMP, [width - 0.27, 0.92, -hl + 0.08], [0.36, 0.24, 0.16]);
  other.pair(AMBER, [width - 0.08, 0.92, -hl + 0.16], [0.08, 0.2, 0.16]);
  other.pair(TAIL, [width - 0.1, 1.05, hl - 0.01], [0.13, 0.46, 0.06]);
  other.pair(DARK, [width + 0.13, 1.44, -hl + 0.92], [0.22, 0.34, 0.12]);
  other.pair(DARK, [width + 0.01, 1.05, -hl + 1.98], [0.03, 0.04, 0.18]);
  other.plate(0.66, hl + 0.03, true);
  other.plate(0.62, -hl - 0.04);
  other.wheels(type.hw, 0.35, [-wb / 2 - 0.1, wb / 2 - 0.1]);
  return other.finish();
}
