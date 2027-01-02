// The measured outline of the ground and the inner edge at the pitch
import type { Position } from '../../../shared/geometry';

/** Place in the frame of the pitch: u along it (east), v across it (south) */
export type Spot = readonly [u: number, v: number];
/** Corner of the outline with the height of the ground before it */
export type Corner = readonly [u: number, v: number, ground: number];
export interface Gate {
  s: number;
  a: number;
  b: number;
  u: number;
}

export const Y0 = -11.65;
const CX = -5387.22;
const CZ = 1796.02;
export const ANG = (23 * Math.PI) / 180;
export const CO = Math.cos(ANG);
export const SI = Math.sin(ANG);

export const HA = 59.2;
export const HB = 39.4;
const HC = 9;
export const TUN = 4.6;

/** Two entrances: east on the axis, west beside the annex */
export const GATES: readonly Gate[] = [
  { s: 1, a: -3, b: 3, u: 83.2 },
  { s: -1, a: 15.6, b: 21.2, u: 83.05 },
];

const RAW: readonly Corner[] = [
  [83.2, -3, -11.4],
  [83.2, 3, -11.4],
  [83.1, 31.8, -11.4],
  [81, 38, -11.4],
  [76, 41.5, -11.4],
  [73.4, 45, -11.4],
  [70.6, 49, -11.4],
  [66, 53, -11.4],
  [62, 55.3, -11.4],
  [50, 59, -11.4],
  [43, 60.5, -11.4],
  [35, 61.6, -11.4],
  [25.3, 62.8, -11.5],
  [-3.3, 62.8, -11.5],
  [-11.5, 62.7, -13.8],
  [-18.7, 62.6, -15],
  [-25.5, 61.6, -16],
  [-32.4, 60.3, -16.8],
  [-40, 58.5, -16.4],
  [-47.5, 56.4, -15.5],
  [-58, 52.5, -13],
  [-68.4, 48.7, -11.7],
  [-75, 45.6, -11.6],
  [-81.3, 42.3, -11.6],
  [-83.2, 32.6, -11.65],
  [-82.8, -32.9, -11.65],
  [-81, -42, -11.65],
  [-76.7, -50.8, -11.9],
  [-69.8, -57.2, -11.3],
  [-63.9, -60.1, -14.2],
  [-52, -62.8, -18.3],
  [52.5, -62.8, -16.9],
  [62, -60.5, -13.5],
  [70, -56.3, -12],
  [77.5, -50.5, -11.4],
  [81.6, -40.5, -11.3],
];

export const toWorld = (along2: number, value: number): [number, number] => [
  CX + along2 * CO + value * SI,
  CZ - along2 * SI + value * CO,
];

export const toPitch = (x: number, z: number): [number, number] => [
  (x - CX) * CO - (z - CZ) * SI,
  (x - CX) * SI + (z - CZ) * CO,
];

export function point(along3: number, value2: number, y: number): Position {
  const [x, z] = toWorld(along3, value2);
  return [x, y, z];
}

export const isGateEdge = ([along4, value3]: Corner): boolean =>
  GATES.some(
    (base) =>
      Math.sign(along4) === base.s &&
      Math.abs(Math.abs(along4) - base.u) < 0.01 &&
      (value3 === base.a || value3 === base.b),
  );

export interface Plan {
  outline: readonly Corner[];
  inner: readonly Spot[];
  gateAt: ReadonlyMap<number, Gate>;
  count: number;
}

/** Puts the gates in and cuts long sides into fields of at most 8.5 m */
function cutOutline(): { outline: Corner[]; gateAt: Map<number, Gate> } {
  const west = GATES[1];
  const raw = RAW.flatMap((point2, i): Corner[] =>
    i === 24 && west ? [point2, [-83.05, west.b, -11.65], [-83.05, west.a, -11.65]] : [point2],
  );
  const outline: Corner[] = [];
  const gateAt = new Map<number, Gate>();
  raw.forEach((point3, i) => {
    const item = raw[(i + 1) % raw.length] ?? point3;
    const gate = GATES.find(
      (base2) =>
        Math.sign(point3[0]) === base2.s &&
        Math.min(point3[1], item[1]) === base2.a &&
        Math.max(point3[1], item[1]) === base2.b,
    );
    const count2 = gate
      ? 1
      : Math.max(1, Math.ceil(Math.hypot(item[0] - point3[0], item[1] - point3[1]) / 8.5));
    if (gate) gateAt.set(outline.length, gate);
    for (let step = 0; step < count2; step++)
      outline.push([
        point3[0] + ((item[0] - point3[0]) * step) / count2,
        point3[1] + ((item[1] - point3[1]) * step) / count2,
        point3[2] + ((item[2] - point3[2]) * step) / count2,
      ]);
  });
  return { outline, gateAt };
}

/** Inner edge at the pitch, along the ray from the middle */
function innerOf(point4: Corner): Spot {
  const [along5, value4] = point4;
  if (isGateEdge(point4)) return [HA * Math.sign(along5), value4];
  if (along5 < -83 && value4 > 21.2 && value4 < 32.5) return [-HA, 21.2 + (value4 - 21.2) * 0.175];
  const sign = Math.min(
    HA / Math.abs(along5 || 1e-6),
    HB / Math.abs(value4 || 1e-6),
    (HA + HB - HC) / (Math.abs(along5) + Math.abs(value4)),
  );
  return [along5 * sign, value4 * sign];
}

export function createPlan(): Plan {
  const { outline, gateAt } = cutOutline();
  return { outline, gateAt, inner: outline.map(innerOf), count: outline.length };
}
