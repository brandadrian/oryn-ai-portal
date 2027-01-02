import type { Hall } from './site';

export const LENGTH = 9.9;
export const WIDTH = 3.77;
export const FLOOR = 6.3;
export const RIDGE = -1;
export const TOP = 11;
export const EAVE_FRONT = 2.45;
const EAVE_BACK = -4.5;
const RISE = 0.52;
/** Start of the roof before the hall */
const OVERHANG = -1.35;
export const RED = 0x94332b;
export const DARK_RED = 0x6f2822;
export const STONE = 0xa09a8e;

/** Height of the roof at depth `w` */
export const roofAt = (depth: number): number => TOP - Math.abs(depth - RIDGE) * RISE;

function drawRoofFaces({ site, long }: Hall): void {
  const { slateRoof, soffit } = site.materials;
  const [s0, wl, wr] = [OVERHANG, EAVE_FRONT, EAVE_BACK];
  long.quad(
    slateRoof,
    [s0, roofAt(wl), wl],
    [LENGTH + 0.1, roofAt(wl), wl],
    [LENGTH + 0.1, TOP, RIDGE],
    [s0, TOP, RIDGE],
    5.6,
    1.9,
  );
  long.quad(
    slateRoof,
    [LENGTH + 0.1, roofAt(wr), wr],
    [s0, roofAt(wr), wr],
    [s0, TOP, RIDGE],
    [LENGTH + 0.1, TOP, RIDGE],
    5.6,
    1.9,
  );
  long.quad(
    soffit,
    [s0, roofAt(wl) - 0.09, wl],
    [LENGTH, roofAt(wl) - 0.09, wl],
    [LENGTH, TOP - 0.09, RIDGE],
    [s0, TOP - 0.09, RIDGE],
    5.6,
    1.9,
  );
  long.quad(
    soffit,
    [LENGTH, roofAt(wr) - 0.09, wr],
    [s0, roofAt(wr) - 0.09, wr],
    [s0, TOP - 0.09, RIDGE],
    [LENGTH, TOP - 0.09, RIDGE],
    5.6,
    1.9,
  );
}

/** Roof with a thick ridge, underside of rafters, red barge boards and the gutter */
export function drawRoof(hall: Hall): void {
  const { long } = hall;
  const [s0, wl, wr] = [OVERHANG, EAVE_FRONT, EAVE_BACK];
  drawRoofFaces(hall);
  for (let along = s0 + 0.15; along < LENGTH; along += 0.42)
    long.box(along, TOP + 0.05, RIDGE, 0.4, 0.17, 0.3, 0x6d6862);
  for (const [depth, side] of [
    [wl, 1],
    [wr, -1],
  ] as const) {
    long.beam([s0, roofAt(depth) - 0.13, depth], [s0, TOP - 0.13, RIDGE], 0.24, 0.09, 0x9c372e);
    long.beam([s0 - 0.02, roofAt(depth) + 0.02, depth], [s0 - 0.02, TOP + 0.02, RIDGE], 0.06, 0.14, 0x6d6862);
    const inner = side > 0 ? 0 : -3.7;
    long.beam([0.05, roofAt(inner) - 0.2, inner], [0.05, TOP - 0.2, RIDGE], 0.16, 0.14, RED);
  }
  long.box((s0 + LENGTH) / 2, roofAt(wl) - 0.06, wl + 0.07, LENGTH - s0, 0.13, 0.15, 0x55605a);
  long.beam(
    [LENGTH - 0.25, roofAt(wl) - 0.1, wl],
    [LENGTH - 0.25, roofAt(wl) - 0.7, 1.75],
    0.09,
    0.09,
    0x4a4540,
  );
  long.box(LENGTH - 0.25, 7.4, 1.75, 0.09, 2.4, 0.09, 0x4a4540);
}
