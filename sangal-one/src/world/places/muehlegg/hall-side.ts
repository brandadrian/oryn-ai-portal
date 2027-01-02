import { DARK_RED, FLOOR, LENGTH, RED, roofAt, STONE } from './hall-roof';
import type { Hall } from './site';

const RAIL_M = FLOOR + 0.95;
const TOP_RAIL_M = FLOOR + 2.75;
const HEAD_M = FLOOR + 3.9;

/** One of three bays with St Andrew's cross and two wooden panels */
function drawBay({ site, long }: Hall, bay: number): void {
  const left = (bay * LENGTH) / 3;
  const x = left + 0.95;
  const width = (LENGTH / 3 - 0.95) / 2;
  const braces = bay ? 0x5a2a24 : RED;
  long.box(left + 0.06, (FLOOR + HEAD_M) / 2, 0.07, 0.17, HEAD_M - FLOOR, 0.14, RED);
  for (const at of [x, x + width])
    long.box(
      at,
      (FLOOR + 0.3 + TOP_RAIL_M) / 2,
      0.07,
      0.12,
      TOP_RAIL_M - FLOOR - 0.3,
      0.12,
      bay || at > x ? DARK_RED : RED,
    );
  long.beam([left + 0.14, RAIL_M + 0.05, 0.07], [x - 0.05, TOP_RAIL_M - 0.05, 0.07], 0.1, 0.08, braces);
  long.beam([left + 0.14, TOP_RAIL_M - 0.05, 0.075], [x - 0.05, RAIL_M + 0.05, 0.075], 0.1, 0.08, braces);
  long.box(left + 0.5, RAIL_M - 0.33, 0.05, 0.1, 0.62, 0.1, RED);
  for (let step = 0; step < 2; step++) {
    long.wall(
      site.materials.ply,
      x + 0.07 + step * width,
      RAIL_M + 0.07,
      x + width - 0.05 + step * width,
      TOP_RAIL_M - 0.08,
      0.07,
      1.4,
    );
    long.box(x + (step + 0.5) * width, RAIL_M - 0.33, 0.05, 0.09, 0.62, 0.1, RED);
  }
}

/** Long side: stone plinth, brick fields below, crosses and panels above */
export function drawLongSide(hall: Hall): void {
  const { long, site } = hall;
  const y = FLOOR;
  long.wall(site.materials.goldBrick, 0, y - 0.2, LENGTH, HEAD_M + 0.2, 0, 1);
  long.box(LENGTH / 2, y + 0.02, 0.03, LENGTH, 0.42, 0.16, STONE);
  long.box(LENGTH / 2, y + 0.28, 0.06, LENGTH, 0.14, 0.13, RED);
  long.box(LENGTH / 2, RAIL_M, 0.06, LENGTH, 0.15, 0.13, RED);
  long.box(LENGTH / 2, TOP_RAIL_M, 0.06, LENGTH, 0.17, 0.13, RED);
  long.box(
    LENGTH / 2,
    (TOP_RAIL_M + HEAD_M) / 2 + 0.1,
    0.03,
    LENGTH,
    HEAD_M - TOP_RAIL_M - 0.1,
    0.05,
    0x7c3a2e,
  );
  for (let bay = 0; bay < 3; bay++) drawBay(hall, bay);
  long.box(LENGTH - 0.07, (y + HEAD_M) / 2, 0.07, 0.17, HEAD_M - y, 0.14, RED);
}

const PORCH_M = 1.95;

/** Canopy: four posts on stone feet with curved braces, a long beam and ties to the wall */
export function drawCanopy({ long, site }: Hall): void {
  const head = roofAt(PORCH_M) - 0.32;
  long.box(LENGTH / 2 + 0.05, head, PORCH_M, LENGTH + 1.9, 0.2, 0.18, RED);
  for (const along of [0, 3.15, 6.3, 9.35]) {
    const place = long.W(along, 0, PORCH_M);
    const ground = site.tools.groundAt(place[0], place[2]);
    long.box(along, (ground + 0.3 + head) / 2, PORCH_M, 0.2, head - ground - 0.3, 0.2, RED);
    long.box(along, ground + 0.17, PORCH_M, 0.33, 0.36, 0.33, 0xb7b1a5);
    long.box(along, ground + 1.9, PORCH_M, 0.25, 0.1, 0.25, RED);
    long.box(along, head - 0.45, PORCH_M, 0.26, 0.12, 0.26, RED);
    for (const side of [-1, 1]) {
      long.beam(
        [along + side * 0.1, head - 0.62, PORCH_M],
        [along + side * 0.3, head - 0.22, PORCH_M],
        0.13,
        0.14,
        RED,
      );
      long.beam(
        [along + side * 0.3, head - 0.22, PORCH_M],
        [along + side * 0.62, head - 0.06, PORCH_M],
        0.12,
        0.14,
        RED,
      );
    }
    long.box(along, head + 0.02, PORCH_M / 2, 0.15, 0.18, PORCH_M + 0.2, RED);
    site.tools.addObstacle({ x: place[0], z: place[2] }, 0.18);
  }
}
