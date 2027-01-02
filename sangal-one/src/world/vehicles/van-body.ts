// Delivery van with a high box, sliding door on the right and two back doors
import type * as T from 'three';
import type { VehicleType } from '../../domain/traffic/vehicle';
import { createBodywork, type Bodywork, type Corner } from './bodywork';
import { AMBER, DARK, GLASS, LAMP, TAIL } from './car-body';

type VanType = Pick<VehicleType, 'hl' | 'hw' | 'hgt' | 'wb'>;

function addHulls(b: Bodywork, { hl, hw: w, hgt: top }: VanType, paint: T.ColorRepresentation): void {
  const u = w - 0.1;
  b.hull(paint, [
    [-hl + 0.12, 0.3, w - 0.06],
    [-hl, 0.5, w - 0.07],
    [-hl + 0.02, 0.86, w - 0.05],
    [-hl + 0.22, 1.08, w - 0.02],
    [-hl + 0.62, 1.24, w],
    [-hl + 1.42, 2.22, u],
    [-hl + 1.75, top - 0.06, u - 0.03],
    [-hl + 2.3, top, u - 0.05],
    [hl - 0.25, top, u - 0.05],
    [hl - 0.05, top - 0.12, u],
    [hl, 1.1, w],
    [hl - 0.02, 0.42, w - 0.03],
    [hl - 0.1, 0.3, w - 0.06],
  ]);
  b.hull(DARK, [
    [-hl + 0.02, 0.24, w - 0.1],
    [-hl - 0.03, 0.5, w - 0.05],
    [-hl + 0.1, 0.56, w + 0.01],
    [hl - 0.05, 0.56, w + 0.01],
    [hl + 0.03, 0.5, w - 0.05],
    [hl, 0.24, w - 0.1],
  ]);
}

/** Windscreen, door windows, door gaps and back doors */
function addWindows(b: Bodywork, { hl, hw: w }: VanType): void {
  const u = w - 0.1;
  const q = (z: number, y: number, x: number): Corner => [x, y + 0.012, z - 0.02];
  b.flat(
    GLASS,
    q(-hl + 0.68, 1.3, -w + 0.14),
    q(-hl + 0.68, 1.3, w - 0.14),
    q(-hl + 1.4, 2.18, u - 0.1),
    q(-hl + 1.4, 2.18, -u + 0.1),
  );
  b.side(GLASS, [
    [-hl + 0.86, 1.3, w + 0.005],
    [-hl + 1.5, 2.06, u + 0.03],
    [-hl + 2.12, 2.06, u + 0.03],
    [-hl + 2.12, 1.3, w + 0.005],
  ]);
  b.side(0x000000, [
    [-hl + 2.2, 0.6, w + 0.006],
    [-hl + 2.22, 0.6, w + 0.006],
    [-hl + 2.22, 2.2, u + 0.012],
    [-hl + 2.2, 2.2, u + 0.012],
  ]);
  b.side(0x000000, [
    [-hl + 0.72, 0.6, w + 0.006],
    [-hl + 0.74, 0.6, w + 0.006],
    [-hl + 0.8, 1.3, w + 0.006],
    [-hl + 0.78, 1.3, w + 0.006],
  ]);
  b.side(
    0x000000,
    [
      [0.9, 0.6, w + 0.006],
      [0.92, 0.6, w + 0.006],
      [0.92, 2.2, u + 0.012],
      [0.9, 2.2, u + 0.012],
    ],
    1,
  );
  b.side(DARK, [
    [-hl + 2.25, 1.28, w + 0.012],
    [hl - 0.2, 1.28, w + 0.012],
    [hl - 0.2, 1.31, w + 0.012],
    [-hl + 2.25, 1.31, w + 0.012],
  ]);
  for (const s of [-1, 1])
    b.flat(
      GLASS,
      [s * 0.07, 1.4, hl + 0.005],
      [s * (w - 0.2), 1.4, hl + 0.005],
      [s * (w - 0.22), 2.06, hl - 0.025],
      [s * 0.07, 2.06, hl - 0.025],
    );
}

/** `number` chooses the number plate. */
export function createVanBody(
  type: VanType,
  paint: T.ColorRepresentation,
  number?: number,
): T.BufferGeometry {
  const b = createBodywork(number);
  const { hl, hw: w, wb } = type;
  addHulls(b, type, paint);
  addWindows(b, type);
  b.block(0x000000, [0, 1.3, hl - 0.005], [0.02, 1.6, 0.02]);
  b.block(DARK, [0, 0.84, -hl + 0.02], [1.05, 0.2, 0.06]);
  b.pair(LAMP, [w - 0.27, 0.92, -hl + 0.08], [0.36, 0.24, 0.16]);
  b.pair(AMBER, [w - 0.08, 0.92, -hl + 0.16], [0.08, 0.2, 0.16]);
  b.pair(TAIL, [w - 0.1, 1.05, hl - 0.01], [0.13, 0.46, 0.06]);
  b.pair(DARK, [w + 0.13, 1.44, -hl + 0.92], [0.22, 0.34, 0.12]);
  b.pair(DARK, [w + 0.01, 1.05, -hl + 1.98], [0.03, 0.04, 0.18]);
  b.plate(0.66, hl + 0.03, true);
  b.plate(0.62, -hl - 0.04);
  b.wheels(type.hw, 0.35, [-wb / 2 - 0.1, wb / 2 - 0.1]);
  return b.finish();
}
