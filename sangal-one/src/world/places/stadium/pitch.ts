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
  const item = (along: number, value: number): Position => point(along, value, Y0 + 0.09);
  faces.quad(
    bowl.materials.pitch,
    0xffffff,
    [item(-HA, -HB), item(HA, -HB), item(HA, HB), item(-HA, HB)],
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
  for (const sign of [-1, 1]) {
    const along2 = 52.5 * sign;
    const fourth = 2.3 * sign;
    const rise = 2.44;
    for (const value2 of [-3.66, 3.66]) {
      bowl.part(point(along2, value2, Y0 + rise / 2), [0.12, rise, 0.12], POST, ANG);
      bowl.bar(
        point(along2 + fourth, value2, Y0),
        point(along2 + fourth, value2, Y0 + rise - 0.3),
        [0.06, 0.06],
        0xd5d8d8,
      );
      bowl.bar(
        point(along2, value2, Y0 + rise),
        point(along2 + fourth, value2, Y0 + rise - 0.3),
        [0.06, 0.06],
        0xd5d8d8,
      );
    }
    bowl.part(point(along2, 0, Y0 + rise), [0.12, 0.12, 7.44], POST, ANG);
    drawNet(bowl, nets, along2, fourth);
  }
}

/** Back, sides and roof of a net */
function drawNet(bowl: Bowl, nets: ColoredFaces, along2: number, fourth: number): void {
  const { net } = bowl.materials;
  const rise = 2.44;
  nets.quad(
    net,
    0xffffff,
    [
      point(along2 + fourth, -3.66, Y0),
      point(along2 + fourth, 3.66, Y0),
      point(along2 + fourth, 3.66, Y0 + rise - 0.3),
      point(along2 + fourth, -3.66, Y0 + rise - 0.3),
    ],
    NET_ROOF,
  );
  for (const value3 of [-3.66, 3.66])
    nets.quad(
      net,
      0xffffff,
      [
        point(along2, value3, Y0),
        point(along2 + fourth, value3, Y0),
        point(along2 + fourth, value3, Y0 + rise - 0.3),
        point(along2, value3, Y0 + rise),
      ],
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
      point(along2, -3.66, Y0 + rise),
      point(along2, 3.66, Y0 + rise),
      point(along2 + fourth, 3.66, Y0 + rise - 0.3),
      point(along2 + fourth, -3.66, Y0 + rise - 0.3),
    ],
    NET_ROOF,
  );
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
function blockBoard(tile: StadiumTile, [first, second]: Spot, [third, fourth2]: Spot, eave: Spot): void {
  const [x, z] = toWorld(first, second);
  const [endX, endZ] = toWorld(third, fourth2);
  const point2 = 0.25;
  tile.solids.push([
    Math.min(x, endX) - point2,
    Math.max(x, endX) + point2,
    Math.min(z, endZ) - point2,
    Math.max(z, endZ) + point2,
    [
      ...toWorld(first - eave[1] * -0.2, second - eave[0] * 0.2),
      ...toWorld(third - eave[1] * -0.2, fourth2 - eave[0] * 0.2),
      ...toWorld(third - eave[1] * 0.5, fourth2 + eave[0] * 0.5),
      ...toWorld(first - eave[1] * 0.5, second + eave[0] * 0.5),
    ],
  ]);
}

/** One run of boards with both faces and the dark top, returns its length */
function drawBoard(
  bowl: Bowl,
  faces: ColoredFaces,
  tile: StadiumTile,
  [first2, second2, third2, fourth3]: readonly [number, number, number, number],
  run: number,
): number {
  const { boards } = bowl.materials;
  const length2 = Math.hypot(third2 - first2, fourth3 - second2);
  const eave2: Spot = [(third2 - first2) / length2, (fourth3 - second2) / length2];
  const count: Spot = [-eave2[1] * 0.3, eave2[0] * 0.3];
  for (const [options, x0, x1] of [
    [1, 0, 1],
    [0, 1, 0],
  ] as const)
    faces.quad(
      boards,
      0xffffff,
      [
        point(first2 + count[0] * options, second2 + count[1] * options, Y0),
        point(third2 + count[0] * options, fourth3 + count[1] * options, Y0),
        point(third2 + count[0] * options, fourth3 + count[1] * options, Y0 + 0.95),
        point(first2 + count[0] * options, second2 + count[1] * options, Y0 + 0.95),
      ],
      [
        [(run + length2 * x0) / 24, 0],
        [(run + length2 * x1) / 24, 0],
        [(run + length2 * x1) / 24, 1],
        [(run + length2 * x0) / 24, 1],
      ],
    );
  faces.quad(
    boards,
    0x1d2326,
    [
      point(first2, second2, Y0 + 0.95),
      point(third2, fourth3, Y0 + 0.95),
      point(third2 + count[0], fourth3 + count[1], Y0 + 0.95),
      point(first2 + count[0], second2 + count[1], Y0 + 0.95),
    ],
    [
      [0.01, 0],
      [0.011, 0],
      [0.011, 0.1],
      [0.01, 0.1],
    ],
  );
  blockBoard(tile, [first2, second2], [third2, fourth3], eave2);
  return length2;
}

/** Boards around the pitch, open before the entrances and the benches */
export function drawBoards(bowl: Bowl, faces: ColoredFaces, tile: StadiumTile): void {
  let run = 0;
  for (const board of BOARD_RUNS) run += drawBoard(bowl, faces, tile, board, run);
}

/** Players' tunnel between the benches with its tent, and the benches */
export function drawBenches(bowl: Bowl): void {
  const color = (value4: number): number => (value4 % 2 ? WHITE_TENT : GREEN);
  for (let value5 = 0; value5 < 5; value5++)
    bowl.part(point(0, -38.6 + value5 * 0.8, Y0 + 2.55), [3.3, 0.12, 0.82], color(value5), ANG);
  for (const sign2 of [-1, 1])
    for (let value6 = 0; value6 < 5; value6++)
      bowl.part(point(sign2 * 1.6, -38.6 + value6 * 0.8, Y0 + 1.25), [0.1, 2.5, 0.82], color(value6), ANG);
  bowl.part(point(0, -39.2, Y0 + 1.3), [3.1, 2.5, 0.3], 0x0f1214, ANG);
  for (const along3 of [-9.5, 9.5]) drawDugout(bowl, along3);
}

function drawDugout(bowl: Bowl, along4: number): void {
  bowl.part(point(along4, -38.9, Y0 + 1.1), [10, 2.2, 0.12], 0x2c3236, ANG);
  bowl.batch.part('pane', point(along4, -38.8, Y0 + 1.25), [9.8, 1.7, 1], ANG, 0xcfe3ea);
  bowl.part(point(along4, -37.9, Y0 + 2.25), [10.4, 0.12, 2.1], 0xdfe7e9, ANG);
  for (const sign3 of [-1, 1])
    bowl.part(point(along4 + sign3 * 4.9, -38, Y0 + 1.1), [0.12, 2.2, 1.9], 0xb9c4c8, ANG);
  for (let step = -4; step <= 4; step++) {
    bowl.part(point(along4 + step * 1.02, -38.2, Y0 + 0.5), [0.55, 0.14, 0.5], GREEN, ANG);
    bowl.part(point(along4 + step * 1.02, -38.5, Y0 + 0.9), [0.55, 0.75, 0.12], GREEN, ANG);
  }
}

export function drawCornerFlags(bowl: Bowl): void {
  for (const [along5, value7] of [
    [-52.5, -34],
    [52.5, -34],
    [52.5, 34],
    [-52.5, 34],
  ] as const) {
    bowl.part(point(along5, value7, Y0 + 0.75), [0.05, 1.5, 0.05], POST, 0);
    bowl.part(point(along5 + 0.2, value7, Y0 + 1.3), [0.42, 0.32, 0.02], 0xf2c232, ANG);
  }
}
