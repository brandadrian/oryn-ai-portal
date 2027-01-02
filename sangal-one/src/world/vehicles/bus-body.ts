// City buses, articulated buses and the post bus. Part 0 is the front part, then the parts behind the joints.
// Colours and cross sections come from content/<year>/road-vehicles.json
import type * as T from 'three';
import type { BusLookContent, RoadVehiclesContent } from '../../content/schemas/road-vehicles';
import type { VehicleType } from '../../domain/traffic/vehicle';
import { createBodywork, type Bodywork, type Corner } from './bodywork';
import { addFront } from './bus-front';
import { AMBER, DARK, TAIL } from './car-body';

export type BusLookName = 'hess' | 'man' | 'post';
export type BusType = Pick<VehicleType, 'hl' | 'kind' | 'tails'>;

export interface BusStyle {
  look: BusLookContent;
  name: BusLookName;
  colors: RoadVehiclesContent['busColors'];
}

export interface BusPart {
  b: Bodywork;
  style: BusStyle;
  hl: number;
  part: number;
  /** Start of the body: behind the front for the front part */
  start: number;
  quad: (a: Corner, b: Corner, c: Corner, d: Corner, color: T.ColorRepresentation) => void;
}

const WINDOW_TINTS = [0x25323a, 0x2e3c44, 0x202c33];

/** Axles and middles of the doors from the front of the part */
export function busPlan(
  type: Pick<VehicleType, 'tails'>,
  part: number,
): { axles: number[]; doors: number[] } {
  const tails = type.tails ?? [];
  const n = tails.length;
  if (!n) return { axles: [2.75, 8.65], doors: [1.55, 5.75, 10.45] };
  if (!part) return { axles: [2.75, 8.75], doors: [1.55, 5.6] };
  return { axles: [(tails[part - 1]?.[1] ?? 0) - 0.65], doors: [part === n && n === 1 ? 2.5 : 2.15] };
}

function addWindows(p: BusPart, [y, o]: readonly number[], [top, topInset]: readonly number[]): void {
  const { b, hl, start: zs, part } = p;
  const w = p.style.look.w;
  const n = Math.round((hl - zs) / 1.45);
  for (let k = 0; k < n; k++) {
    const a = zs + ((hl - zs) * k) / n;
    const c = zs + ((hl - zs) * (k + 1)) / n;
    const u = 0.03;
    b.side(WINDOW_TINTS[(k * 7 + part) % 3] ?? 0, [
      [a, y ?? 0, w + (o ?? 0)],
      [a, top ?? 0, w + (topInset ?? 0)],
      [c, top ?? 0, w + (topInset ?? 0)],
      [c, y ?? 0, w + (o ?? 0)],
    ]);
    b.side(0x0b0e10, [
      [c - u, y ?? 0, w + 0.006],
      [c - u, top ?? 0, w + (topInset ?? 0) + 0.006],
      [c + u, top ?? 0, w + (topInset ?? 0) + 0.006],
      [c + u, y ?? 0, w + 0.006],
    ]);
    // Tilting windows at the top
    if (k % 2)
      b.side(0x10171b, [
        [a + 0.1, (top ?? 0) - 0.36, w + 0.004],
        [a + 0.1, (top ?? 0) - 0.33, w + 0.004],
        [c - 0.1, (top ?? 0) - 0.33, w + 0.004],
        [c - 0.1, (top ?? 0) - 0.36, w + 0.004],
      ]);
  }
}

/** The body band by band, the band of windows in single panes */
function addBands(p: BusPart): void {
  const { b, hl, start: zs } = p;
  const { sec, w } = p.style.look;
  sec.forEach((band, i) => {
    const next = sec[i + 1];
    if (!next) return;
    const [y, o] = band;
    const [top, topInset] = next;
    const color = band[2];
    if (color)
      b.side(color, [
        [zs, y, w + o],
        [zs, top, w + topInset],
        [hl, top, w + topInset],
        [hl, y, w + o],
      ]);
    else addWindows(p, [y, o], [top, topInset]);
  });
}

/** Doors on the right side, with two wings */
function addDoors(p: BusPart, doors: readonly number[]): void {
  const { b, hl } = p;
  const { w, frame } = p.style.look;
  for (const d of doors) {
    const z = -hl + d;
    b.side(
      p.style.colors.black,
      [
        [z - 0.66, 0.34, w + 0.012],
        [z - 0.66, 2.44, w - 0.006],
        [z + 0.66, 2.44, w - 0.006],
        [z + 0.66, 0.34, w + 0.012],
      ],
      1,
    );
    for (const e of [-0.33, 0.33]) {
      b.side(
        frame,
        [
          [z + e - 0.3, 0.4, w + 0.018],
          [z + e - 0.3, 2.38, w],
          [z + e + 0.3, 2.38, w],
          [z + e + 0.3, 0.4, w + 0.018],
        ],
        1,
      );
      b.side(
        0x26343b,
        [
          [z + e - 0.24, 0.48, w + 0.024],
          [z + e - 0.24, 2.32, w + 0.006],
          [z + e + 0.24, 2.32, w + 0.006],
          [z + e + 0.24, 0.48, w + 0.024],
        ],
        1,
      );
    }
  }
}

function addBack(p: BusPart): void {
  const { b, hl, quad } = p;
  const { sec, w } = p.style.look;
  const { grey, white, black } = p.style.colors;
  const red = p.style.name === 'post' ? p.style.colors.yellow : p.style.colors.red;
  const z = hl + 0.05;
  sec.forEach(([y, o], i) => {
    const next = sec[i + 1];
    if (!next) return;
    const [top, topInset] = next;
    const color = y < 0.5 ? grey : y < 2.8 ? red : white;
    const e = y < 2.8 ? 0.05 : 0.05 - 0.03 * (i - 5);
    const f = top < 2.95 ? 0.05 : 0.05 - 0.03 * (i - 4);
    const p0 = w + o;
    const q0 = w + topInset;
    quad(
      [-p0 + 0.06, y, hl + e],
      [p0 - 0.06, y, hl + e],
      [q0 - 0.06, top, hl + f],
      [-q0 + 0.06, top, hl + f],
      color,
    );
    for (const s of [-1, 1])
      quad(
        [s * p0, y, hl],
        [s * (p0 - 0.06), y, hl + e],
        [s * (q0 - 0.06), top, hl + f],
        [s * q0, top, hl],
        color,
      );
  });
  b.flat(
    black,
    [-w + 0.2, 1.5, z + 0.008],
    [w - 0.2, 1.5, z + 0.008],
    [w - 0.24, 2.72, z + 0.008],
    [-w + 0.24, 2.72, z + 0.008],
  );
  b.pair(TAIL, [w - 0.16, 1.22, z], [0.14, 0.34, 0.04]);
  b.pair(AMBER, [w - 0.16, 0.98, z], [0.14, 0.12, 0.04]);
  b.pair(0xe9e9e4, [w - 0.16, 0.84, z], [0.14, 0.1, 0.04]);
  b.block(DARK, [0, 1.08, z], [1.5, 0.4, 0.03]);
  for (let i = 0; i < 4; i++) b.block(0x3a3e41, [0, 0.95 + i * 0.09, z + 0.016], [1.4, 0.02, 0.02]);
  b.block(DARK, [0, 0.36, hl], [2.2, 0.14, 0.12]);
}

/** Roof boxes, and the lowered current collectors of the trolleybuses */
function addRoof(p: BusPart, type: BusType): void {
  const { b, part } = p;
  const top = p.style.look.sec.at(-1)?.[0] ?? 0;
  if (p.style.name !== 'hess') {
    b.block(0xe7e8e6, [0, top + 0.07, -2.9], [1.6, 0.18, 2.3]);
    b.block(0xe7e8e6, [0, top + 0.09, 2.9], [1.7, 0.22, 2.8]);
    return;
  }
  b.block(0xe7e8e6, [0, top + 0.06, part ? -0.2 : -0.9], [1.7, 0.2, part ? 2.2 : 2.6]);
  if (!part) b.block(0xdcdedd, [0, top + 0.05, 2.3], [1.6, 0.16, 1.8]);
  const tails = type.tails?.length ?? 0;
  if ((part === 1 && tails === 2) || (!part && tails === 1)) {
    const z = part ? 0.5 : 2.6;
    for (const s of [-0.28, 0.28]) {
      b.block(0x3b4044, [s, top + 0.2, z], [0.14, 0.14, 0.5]);
      for (let i = 0; i < 5; i++)
        b.block(i % 2 ? 0xc62a2a : 0xe8e8e4, [s * 1.3, top + 0.3, z - 4.2 + i * 0.84], [0.05, 0.05, 0.84]);
    }
  }
}

export function createBusBody(type: BusType, style: BusStyle, part = 0): T.BufferGeometry {
  const b = createBodywork();
  const { hl } = type;
  const w = style.look.w;
  const isLast = part === (type.tails?.length ?? 0);
  const { axles, doors } = busPlan(type, part);
  const quad: BusPart['quad'] = (a, c, d, e, color) => {
    b.flat(color, a, c, d, e);
  };
  const p: BusPart = { b, style, hl, part, start: part ? -hl : -hl + 1.02, quad };
  addBands(p);
  addDoors(p, doors);
  if (!part) addFront(p);
  else quad([-w, 0.5, -hl], [w, 0.5, -hl], [w - 0.1, 3, -hl], [-w + 0.1, 3, -hl], 0x3a3c3e);
  if (isLast) addBack(p);
  else quad([-w, 0.5, hl], [w, 0.5, hl], [w - 0.1, 3, hl], [-w + 0.1, 3, hl], 0x3a3c3e);
  addRoof(p, type);
  b.wheels(
    w,
    0.48,
    axles.map((a) => -hl + a),
    0.3,
  );
  return b.finish();
}
