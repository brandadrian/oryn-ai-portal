// City buses, articulated buses and the post bus. Part 0 is the front part, then the parts behind the joints.
// Colours and cross sections come from content/<year>/road-vehicles.json
import type * as THREE from 'three';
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
  quad: (angle: Corner, other: Corner, cell: Corner, dist: Corner, color: THREE.ColorRepresentation) => void;
}

const WINDOW_TINTS = [0x25323a, 0x2e3c44, 0x202c33];

/** Axles and middles of the doors from the front of the part */
export function busPlan(
  type: Pick<VehicleType, 'tails'>,
  part: number,
): { axles: number[]; doors: number[] } {
  const tails = type.tails ?? [];
  const count = tails.length;
  if (!count) return { axles: [2.75, 8.65], doors: [1.55, 5.75, 10.45] };
  if (!part) return { axles: [2.75, 8.75], doors: [1.55, 5.6] };
  return { axles: [(tails[part - 1]?.[1] ?? 0) - 0.65], doors: [part === count && count === 1 ? 2.5 : 2.15] };
}

type Edge = readonly [height: number, inset: number];

/** Panes from the bottom edge to the top edge of the band, with dark frames between them */
function addWindows(part: BusPart, [bottom, bottomInset]: Edge, [top, topInset]: Edge): void {
  const { b: body, hl, start } = part;
  const width = part.style.look.w;
  const count = Math.round((hl - start) / 1.45);
  const frame = 0.03;
  for (let step = 0; step < count; step++) {
    const front = start + ((hl - start) * step) / count;
    const back = start + ((hl - start) * (step + 1)) / count;
    body.side(WINDOW_TINTS[(step * 7 + part.part) % 3] ?? 0, [
      [front, bottom, width + bottomInset],
      [front, top, width + topInset],
      [back, top, width + topInset],
      [back, bottom, width + bottomInset],
    ]);
    body.side(0x0b0e10, [
      [back - frame, bottom, width + 0.006],
      [back - frame, top, width + topInset + 0.006],
      [back + frame, top, width + topInset + 0.006],
      [back + frame, bottom, width + 0.006],
    ]);
    // Tilting windows at the top
    if (step % 2)
      body.side(0x10171b, [
        [front + 0.1, top - 0.36, width + 0.004],
        [front + 0.1, top - 0.33, width + 0.004],
        [back - 0.1, top - 0.33, width + 0.004],
        [back - 0.1, top - 0.36, width + 0.004],
      ]);
  }
}

/** The body band by band, the band of windows in single panes */
function addBands(part: BusPart): void {
  const { b: other, hl, start: zs } = part;
  const { sec, w: width } = part.style.look;
  sec.forEach((band, i) => {
    const next = sec[i + 1];
    if (!next) return;
    const [y, obj] = band;
    const [top, topInset] = next;
    const color = band[2];
    if (color)
      other.side(color, [
        [zs, y, width + obj],
        [zs, top, width + topInset],
        [hl, top, width + topInset],
        [hl, y, width + obj],
      ]);
    else addWindows(part, [y, obj], [top, topInset]);
  });
}

/** Doors on the right side, with two wings */
function addDoors(part: BusPart, doors: readonly number[]): void {
  const { b: other, hl } = part;
  const { w: width, frame } = part.style.look;
  for (const dist of doors) {
    const z = -hl + dist;
    other.side(
      part.style.colors.black,
      [
        [z - 0.66, 0.34, width + 0.012],
        [z - 0.66, 2.44, width - 0.006],
        [z + 0.66, 2.44, width - 0.006],
        [z + 0.66, 0.34, width + 0.012],
      ],
      1,
    );
    for (const entry of [-0.33, 0.33]) {
      other.side(
        frame,
        [
          [z + entry - 0.3, 0.4, width + 0.018],
          [z + entry - 0.3, 2.38, width],
          [z + entry + 0.3, 2.38, width],
          [z + entry + 0.3, 0.4, width + 0.018],
        ],
        1,
      );
      other.side(
        0x26343b,
        [
          [z + entry - 0.24, 0.48, width + 0.024],
          [z + entry - 0.24, 2.32, width + 0.006],
          [z + entry + 0.24, 2.32, width + 0.006],
          [z + entry + 0.24, 0.48, width + 0.024],
        ],
        1,
      );
    }
  }
}

function addBack(part: BusPart): void {
  const { b: other, hl, quad } = part;
  const { sec, w: width } = part.style.look;
  const { grey, white, black } = part.style.colors;
  const red = part.style.name === 'post' ? part.style.colors.yellow : part.style.colors.red;
  const z = hl + 0.05;
  sec.forEach(([y, obj], i) => {
    const next = sec[i + 1];
    if (!next) return;
    const [top, topInset] = next;
    const color = y < 0.5 ? grey : y < 2.8 ? red : white;
    const entry = y < 2.8 ? 0.05 : 0.05 - 0.03 * (i - 5);
    const share = top < 2.95 ? 0.05 : 0.05 - 0.03 * (i - 4);
    const p0 = width + obj;
    const q0 = width + topInset;
    quad(
      [-p0 + 0.06, y, hl + entry],
      [p0 - 0.06, y, hl + entry],
      [q0 - 0.06, top, hl + share],
      [-q0 + 0.06, top, hl + share],
      color,
    );
    for (const side of [-1, 1])
      quad(
        [side * p0, y, hl],
        [side * (p0 - 0.06), y, hl + entry],
        [side * (q0 - 0.06), top, hl + share],
        [side * q0, top, hl],
        color,
      );
  });
  other.flat(
    black,
    [-width + 0.2, 1.5, z + 0.008],
    [width - 0.2, 1.5, z + 0.008],
    [width - 0.24, 2.72, z + 0.008],
    [-width + 0.24, 2.72, z + 0.008],
  );
  other.pair(TAIL, [width - 0.16, 1.22, z], [0.14, 0.34, 0.04]);
  other.pair(AMBER, [width - 0.16, 0.98, z], [0.14, 0.12, 0.04]);
  other.pair(0xe9e9e4, [width - 0.16, 0.84, z], [0.14, 0.1, 0.04]);
  other.block(DARK, [0, 1.08, z], [1.5, 0.4, 0.03]);
  for (let i = 0; i < 4; i++) other.block(0x3a3e41, [0, 0.95 + i * 0.09, z + 0.016], [1.4, 0.02, 0.02]);
  other.block(DARK, [0, 0.36, hl], [2.2, 0.14, 0.12]);
}

/** Roof boxes, and the lowered current collectors of the trolleybuses */
/** Pantograph-like rails on the roof of the articulated Hess buses, with red and white warning stripes */
function addRoofRails(body: BusPart['b'], top: number, z: number): void {
  for (const side of [-0.28, 0.28]) {
    body.block(0x3b4044, [side, top + 0.2, z], [0.14, 0.14, 0.5]);
    for (let i = 0; i < 5; i++)
      body.block(
        i % 2 ? 0xc62a2a : 0xe8e8e4,
        [side * 1.3, top + 0.3, z - 4.2 + i * 0.84],
        [0.05, 0.05, 0.84],
      );
  }
}

function addRoof(busPart: BusPart, type: BusType): void {
  const { b: body, part } = busPart;
  const top = busPart.style.look.sec.at(-1)?.[0] ?? 0;
  if (busPart.style.name !== 'hess') {
    body.block(0xe7e8e6, [0, top + 0.07, -2.9], [1.6, 0.18, 2.3]);
    body.block(0xe7e8e6, [0, top + 0.09, 2.9], [1.7, 0.22, 2.8]);
    return;
  }
  addHessRoof(body, top, part, type.tails?.length ?? 0);
}

function addHessRoof(body: BusPart['b'], top: number, part: number, tails: number): void {
  body.block(0xe7e8e6, [0, top + 0.06, part ? -0.2 : -0.9], [1.7, 0.2, part ? 2.2 : 2.6]);
  if (!part) body.block(0xdcdedd, [0, top + 0.05, 2.3], [1.6, 0.16, 1.8]);
  if ((part === 1 && tails === 2) || (!part && tails === 1)) addRoofRails(body, top, part ? 0.5 : 2.6);
}

export function createBusBody(type: BusType, style: BusStyle, part = 0): THREE.BufferGeometry {
  const other = createBodywork();
  const { hl } = type;
  const width = style.look.w;
  const isLast = part === (type.tails?.length ?? 0);
  const { axles, doors } = busPlan(type, part);
  const quad: BusPart['quad'] = (angle, cell, dist, entry, color) => {
    other.flat(color, angle, cell, dist, entry);
  };
  const partP: BusPart = { b: other, style, hl, part, start: part ? -hl : -hl + 1.02, quad };
  addBands(partP);
  addDoors(partP, doors);
  if (!part) addFront(partP);
  else quad([-width, 0.5, -hl], [width, 0.5, -hl], [width - 0.1, 3, -hl], [-width + 0.1, 3, -hl], 0x3a3c3e);
  if (isLast) addBack(partP);
  else quad([-width, 0.5, hl], [width, 0.5, hl], [width - 0.1, 3, hl], [-width + 0.1, 3, hl], 0x3a3c3e);
  addRoof(partP, type);
  other.wheels(
    width,
    0.48,
    axles.map((angle) => -hl + angle),
    0.3,
  );
  return other.finish();
}
