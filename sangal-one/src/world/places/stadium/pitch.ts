// Pitch with its surround, goals, advertising boards, players' tunnel, benches and corner flags
import type { Position } from '../../../shared/geometry';
import { ColoredFaces, type Uv } from '../place-kit/colored-faces';
import type { StadiumTile } from './ground';
import { GREEN, type Bowl } from './bowl';
import { ANG, HA, HB, Y0, point, toWorld, type Spot } from './plan';

const POST = 0xf6f6f0;
const WHITE_TENT = 0xf4f4ef;
const NET_ROOF: readonly [Uv, Uv, Uv, Uv] = [
  [0, 0],
  [12, 0],
  [12, 4],
  [0, 4],
];

/** The pitch throws no shadow onto itself */
export function drawPitch(bowl: Bowl, faces: ColoredFaces): void {
  const q = (u: number, v: number): Position => point(u, v, Y0 + 0.09);
  faces.quad(
    bowl.materials.pitch,
    0xffffff,
    [q(-HA, -HB), q(HA, -HB), q(HA, HB), q(-HA, HB)],
    [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ],
  );
}

/** Both goals with their nets */
export function drawGoals(bowl: Bowl, nets: ColoredFaces): void {
  const { net } = bowl.materials;
  for (const s of [-1, 1]) {
    const u = 52.5 * s;
    const d = 2.3 * s;
    const h = 2.44;
    for (const v of [-3.66, 3.66]) {
      bowl.part(point(u, v, Y0 + h / 2), [0.12, h, 0.12], POST, ANG);
      bowl.bar(point(u + d, v, Y0), point(u + d, v, Y0 + h - 0.3), [0.06, 0.06], 0xd5d8d8);
      bowl.bar(point(u, v, Y0 + h), point(u + d, v, Y0 + h - 0.3), [0.06, 0.06], 0xd5d8d8);
    }
    bowl.part(point(u, 0, Y0 + h), [0.12, 0.12, 7.44], POST, ANG);
    nets.quad(
      net,
      0xffffff,
      [
        point(u + d, -3.66, Y0),
        point(u + d, 3.66, Y0),
        point(u + d, 3.66, Y0 + h - 0.3),
        point(u + d, -3.66, Y0 + h - 0.3),
      ],
      NET_ROOF,
    );
    for (const v of [-3.66, 3.66])
      nets.quad(
        net,
        0xffffff,
        [point(u, v, Y0), point(u + d, v, Y0), point(u + d, v, Y0 + h - 0.3), point(u, v, Y0 + h)],
        [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
        ],
      );
    nets.quad(
      net,
      0xffffff,
      [
        point(u, -3.66, Y0 + h),
        point(u, 3.66, Y0 + h),
        point(u + d, 3.66, Y0 + h - 0.3),
        point(u + d, -3.66, Y0 + h - 0.3),
      ],
      NET_ROOF,
    );
  }
}

const BOARD_RUNS: readonly (readonly [number, number, number, number])[] = [
  [46, 37, -46, 37],
  [-51, 36.4, -56.4, 31],
  [-56.4, 31, -56.4, 22.5],
  [-56.4, 14, -56.4, -31],
  [-56.4, -31, -51, -36.4],
  [51, -36.4, 56.4, -31],
  [-46, -37, -17, -37],
  [17, -37, 46, -37],
  [56.4, -31, 56.4, -4.5],
  [56.4, 4.5, 56.4, 31],
  [56.4, 31, 51, 36.4],
];

/** A run of boards cannot be walked through */
function blockBoard(tile: StadiumTile, [a, b]: Spot, [c, d]: Spot, e: Spot): void {
  const [x, z] = toWorld(a, b);
  const [endX, endZ] = toWorld(c, d);
  const p = 0.25;
  tile.solids.push([
    Math.min(x, endX) - p,
    Math.max(x, endX) + p,
    Math.min(z, endZ) - p,
    Math.max(z, endZ) + p,
    [
      ...toWorld(a - e[1] * -0.2, b - e[0] * 0.2),
      ...toWorld(c - e[1] * -0.2, d - e[0] * 0.2),
      ...toWorld(c - e[1] * 0.5, d + e[0] * 0.5),
      ...toWorld(a - e[1] * 0.5, b + e[0] * 0.5),
    ],
  ]);
}

/** One run of boards with both faces and the dark top, returns its length */
function drawBoard(
  bowl: Bowl,
  faces: ColoredFaces,
  tile: StadiumTile,
  [a, b, c, d]: readonly [number, number, number, number],
  run: number,
): number {
  const { boards } = bowl.materials;
  const l = Math.hypot(c - a, d - b);
  const e: Spot = [(c - a) / l, (d - b) / l];
  const n: Spot = [-e[1] * 0.3, e[0] * 0.3];
  for (const [o, x0, x1] of [
    [1, 0, 1],
    [0, 1, 0],
  ] as const)
    faces.quad(
      boards,
      0xffffff,
      [
        point(a + n[0] * o, b + n[1] * o, Y0),
        point(c + n[0] * o, d + n[1] * o, Y0),
        point(c + n[0] * o, d + n[1] * o, Y0 + 0.95),
        point(a + n[0] * o, b + n[1] * o, Y0 + 0.95),
      ],
      [
        [(run + l * x0) / 24, 0],
        [(run + l * x1) / 24, 0],
        [(run + l * x1) / 24, 1],
        [(run + l * x0) / 24, 1],
      ],
    );
  faces.quad(
    boards,
    0x1d2326,
    [
      point(a, b, Y0 + 0.95),
      point(c, d, Y0 + 0.95),
      point(c + n[0], d + n[1], Y0 + 0.95),
      point(a + n[0], b + n[1], Y0 + 0.95),
    ],
    [
      [0.01, 0],
      [0.011, 0],
      [0.011, 0.1],
      [0.01, 0.1],
    ],
  );
  blockBoard(tile, [a, b], [c, d], e);
  return l;
}

/** Boards around the pitch, open before the entrances and the benches */
export function drawBoards(bowl: Bowl, faces: ColoredFaces, tile: StadiumTile): void {
  let run = 0;
  for (const board of BOARD_RUNS) run += drawBoard(bowl, faces, tile, board, run);
}

/** Players' tunnel between the benches with its tent, and the benches */
export function drawBenches(bowl: Bowl): void {
  const color = (v: number): number => (v % 2 ? WHITE_TENT : GREEN);
  for (let v = 0; v < 5; v++)
    bowl.part(point(0, -38.6 + v * 0.8, Y0 + 2.55), [3.3, 0.12, 0.82], color(v), ANG);
  for (const s of [-1, 1])
    for (let v = 0; v < 5; v++)
      bowl.part(point(s * 1.6, -38.6 + v * 0.8, Y0 + 1.25), [0.1, 2.5, 0.82], color(v), ANG);
  bowl.part(point(0, -39.2, Y0 + 1.3), [3.1, 2.5, 0.3], 0x0f1214, ANG);
  for (const u of [-9.5, 9.5]) drawDugout(bowl, u);
}

function drawDugout(bowl: Bowl, u: number): void {
  bowl.part(point(u, -38.9, Y0 + 1.1), [10, 2.2, 0.12], 0x2c3236, ANG);
  bowl.batch.part('pane', point(u, -38.8, Y0 + 1.25), [9.8, 1.7, 1], ANG, 0xcfe3ea);
  bowl.part(point(u, -37.9, Y0 + 2.25), [10.4, 0.12, 2.1], 0xdfe7e9, ANG);
  for (const s of [-1, 1]) bowl.part(point(u + s * 4.9, -38, Y0 + 1.1), [0.12, 2.2, 1.9], 0xb9c4c8, ANG);
  for (let k = -4; k <= 4; k++) {
    bowl.part(point(u + k * 1.02, -38.2, Y0 + 0.5), [0.55, 0.14, 0.5], GREEN, ANG);
    bowl.part(point(u + k * 1.02, -38.5, Y0 + 0.9), [0.55, 0.75, 0.12], GREEN, ANG);
  }
}

export function drawCornerFlags(bowl: Bowl): void {
  for (const [u, v] of [
    [-52.5, -34],
    [52.5, -34],
    [52.5, 34],
    [-52.5, 34],
  ] as const) {
    bowl.part(point(u, v, Y0 + 0.75), [0.05, 1.5, 0.05], POST, 0);
    bowl.part(point(u + 0.2, v, Y0 + 1.3), [0.42, 0.32, 0.02], 0xf2c232, ANG);
  }
}
