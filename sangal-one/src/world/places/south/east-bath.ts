import type { Position } from '../../../shared/geometry';
import { CONCRETE, MINT_POST, RED, TEAL, drawBarge, drawBathHouse, drawGutter } from './bath-house';
import { drawBeam } from './hand-place';
import { drawMeasuredShape, onlyRoof } from './measured-shape';
import { placeAt, type SouthSite } from './site';

const HOUSE = '125066692';
const WATER = 101;
const FLOOR = 101.8;
const EAVE = 104.15;
const SHAFT_IRON = 0x3b3a34;
const LADDER = 0xb9bdbd;
const FOOT = 0x8a8371;
const PALE = 0xd9d2bf;

// prettier-ignore
const GUTTERS: readonly (readonly [Position, Position])[] = [
  [[714.9, 103.9, 375.5], [718.3, 103.9, 388.1]],
  [[702.9, 103.9, 360.4], [711.7, 103.9, 369.1]],
  [[711.7, 103.9, 369.1], [713.6, 103.9, 372.3]],
  [[713.6, 103.9, 372.3], [714.9, 103.9, 375.5]],
  [[720.1, 103.9, 374.1], [723.5, 103.9, 386.7]],
  [[706.3, 103.9, 356.9], [715.2, 103.9, 365.6]],
];
// prettier-ignore
const MIDDLE_FLOOR: readonly (readonly [number, number])[] = [
  [712.1, 369.3], [713.5, 371.9], [716, 375.6], [719, 374.4], [717.3, 369.3], [714.4, 366.9],
];
// prettier-ignore
const MIDDLE_POSTS: readonly (readonly [number, number])[] = [[712.5, 369.6], [713.6, 371.8], [715.2, 374.2]];
// prettier-ignore
const MIDDLE_WALLS: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [
  [[714.95, 366.3], [716.3, 367.65]],
  [[719.3, 372.5], [719.45, 374.3]],
];

/** The two wings along the bent shore */
function drawWings(site: SouthSite): void {
  const base = {
    f: FLOOR,
    e: EAVE,
    lv: WATER,
    W: 3.65,
    top: 105.7,
    post: MINT_POST,
    board: site.materials.mint,
  };
  drawBathHouse(site, {
    ...base,
    board: site.materials.sage,
    x: 719.4,
    z: 381,
    n: [0.965, -0.263],
    L: 13,
    curt: [2.1, 0],
    ends: [1, 0],
    block: [[-1, 2.6]],
  });
  drawBathHouse(site, {
    ...base,
    board: site.materials.sage,
    x: 709.4,
    z: 363.4,
    n: [0.703, -0.711],
    L: 12,
    curt: [0, 2],
    ends: [0, 1],
    block: [[1, 2]],
  });
  drawBarge(site, [
    [718.35, 103.95, 388.15],
    [720.65, 105.85, 387.55],
    [723.55, 103.95, 386.75],
  ]);
  drawBarge(site, [
    [702.85, 103.95, 360.45],
    [704.25, 105.85, 358.85],
    [706.25, 103.95, 356.85],
  ]);
  for (const gutter of GUTTERS) drawGutter(site, gutter);
}

/** Middle part at the bend: floor, wall, posts */
function drawMiddle(site: SouthSite): void {
  const { batch, materials } = site;
  const groundAt = site.tools.groundAt;
  const floor = FLOOR - 0.01;
  const first = MIDDLE_FLOOR[0] ?? [0, 0];
  for (let i = 1; i < MIDDLE_FLOOR.length - 1; i++) {
    const corners = [first, MIDDLE_FLOOR[i] ?? first, MIDDLE_FLOOR[i + 1] ?? first];
    const [first2, second, third] = corners.map(([x, z]): Position => [x, floor, z]);
    if (first2 && second && third)
      batch.triangle(
        materials.deck,
        [first2, second, third],
        corners.flatMap(([x, z]) => [x / 2.2, z / 2.2]),
      );
  }
  for (const [x, z] of MIDDLE_POSTS) {
    batch.box([x, (FLOOR + EAVE) / 2 - groundAt(x, z), z], [0.14, EAVE - FLOOR, 0.14], MINT_POST);
    batch.box([x, (FLOOR + WATER) / 2 - 0.5 - groundAt(x, z), z], [0.4, FLOOR - WATER + 0.7, 0.5], CONCRETE);
  }
  drawBeam(batch, [712.1, FLOOR - 0.12, 369.3], [713.4, FLOOR - 0.12, 371.9], [0.24, 0.1], FOOT);
  drawBeam(batch, [713.4, FLOOR - 0.12, 371.9], [715.8, FLOOR - 0.12, 375.3], [0.24, 0.1], FOOT);
  drawBeam(batch, [712.3, EAVE - 0.06, 369.3], [713.6, EAVE - 0.06, 371.8], [0.18, 0.16], MINT_POST);
  drawBeam(batch, [713.6, EAVE - 0.06, 371.8], [716, EAVE - 0.06, 375.3], [0.18, 0.16], MINT_POST);
  for (const [first3, second2] of MIDDLE_WALLS)
    batch.quad(
      materials.mint,
      [
        [first3[0], FLOOR - 0.4, first3[1]],
        [second2[0], FLOOR - 0.4, second2[1]],
        [second2[0], EAVE + 0.1, second2[1]],
        [first3[0], EAVE + 0.1, first3[1]],
      ],
      0.9,
      1.3,
    );
}

/** Entrance to the land with a red gable */
function drawEntrance(site: SouthSite, changingRooms: string): void {
  const { materials } = site;
  const place = placeAt(site, 716.1, 371.1, 2.123);
  const deep = 1.95;
  const [floor2, eave] = [FLOOR, EAVE];
  place.wall(materials.sage, [2.9, -2.9], [floor2, eave], -0.9);
  place.wall(materials.mint, [-2.9, 2.9], [floor2, eave], deep);
  place.quad(
    materials.mint,
    [
      [-1.35, eave, deep + 0.02],
      [1.35, eave, deep + 0.02],
      [0.25, 106.1, deep + 0.02],
      [-0.25, 106.1, deep + 0.02],
    ],
    1.3,
    1,
  );
  for (const along2 of [-2.85, -1.95, -0.62, 0.62, 1.95, 2.85])
    place.box([along2, (floor2 + eave) / 2, deep + 0.05], [0.14, eave - floor2, 0.1], TEAL);
  for (const y of [floor2 + 0.1, eave - 0.08]) place.box([0, y, deep + 0.05], [5.8, 0.14, 0.1], TEAL);
  place.box([0, floor2 + 2.1, deep + 0.06], [1.3, 0.14, 0.1], TEAL);
  for (let along3 = -0.85; along3 <= 0.86; along3 += 0.155)
    place.box(
      [along3, eave + 0.62 - Math.abs(along3) * 0.55, deep + 0.06],
      [0.07, 1.1 - Math.abs(along3) * 1.1, 0.05],
      0xe2dfc2,
    );
  place.box([0, eave + 0.08, deep + 0.07], [2.3, 0.12, 0.1], TEAL);
  for (const sign2 of [-1, 1]) {
    place.quad(
      materials.tileAged,
      [
        [sign2 * 1.75, 103.95, deep + 0.55],
        [sign2 * 1.95, 103.95, deep - 0.6],
        [0, 106.55, -1.1],
        [0, 106.55, deep + 0.55],
      ],
      1,
      1,
    );
    place.beam([sign2 * 1.72, 103.92, deep + 0.56], [0, 106.5, deep + 0.56], [0.26, 0.08], RED);
    place.beam([sign2 * 1.72, 104.06, deep + 0.58], [0, 106.66, deep + 0.58], [0.06, 0.12], PALE);
    place.box([sign2 * 1.3, floor2 + 1.2, deep + 0.09], [0.62, 1.45, 0.05], 0xe9ece8);
    for (let step = 0; step < 9; step++)
      place.box([sign2 * 1.3, floor2 + 0.58 + step * 0.155, deep + 0.12], [0.54, 0.05, 0.03], 0xcfd4d0);
    place.box([sign2 * 2.1, floor2 + 0.42, deep + 0.35], [1.5, 0.06, 0.34], 0x9c9484);
    for (const item of [-0.6, 0.6])
      place.box([sign2 * 2.1 + item, floor2 + 0.2, deep + 0.35], [0.06, 0.44, 0.3], 0x5d6c6a);
    place.beam([sign2 * 1.9, 103.86, deep + 0.3], [sign2 * 3.1, 103.86, deep + 0.1], [0.16, 0.1], RED);
  }
  place.box([0.0, floor2 + 1.02, deep + 0.02], [1.1, 2.05, 0.08], 0x22302f);
  place.box([-0.38, floor2 + 1.02, deep + 0.32], [0.08, 2, 0.62], 0x54808a);
  const sign = site.labels.get(changingRooms, '#1f4f8f', '#ffffff');
  place.wall(sign, [-0.42, 0.42], [floor2 + 2.2, floor2 + 2.42], deep + 0.13, 1);
  place.wall(sign, [-0.42, 0.42], [floor2 + 2.22, floor2 + 2.4], deep + 0.135, 99);
}

/** Drain shaft with a grid beside the head, bathing ladder */
function drawShaftAndLadder(site: SouthSite): void {
  const shaft = placeAt(site, 722.9, 389.6, -1.9);
  shaft.box([0, WATER + 0.28, 0], [1.5, 0.9, 0.5], CONCRETE);
  shaft.part('arch', [0, WATER + 0.25, 0.27], [0.8, 0.45, 1], 0x14160f);
  for (let step2 = -2; step2 <= 2; step2++)
    shaft.box([step2 * 0.15, WATER + 0.22, 0.3], [0.03, 0.7, 0.03], SHAFT_IRON);
  shaft.box([0, WATER + 0.78, 0.1], [1.7, 0.14, 0.9], 0xa19d92);
  for (const sign3 of [-0.28, 0.28])
    site.batch.box(
      [712.6 + sign3 * 0.6, WATER + 0.75 - site.tools.groundAt(712.6, 371), 371.2 + sign3],
      [0.05, 1.9, 0.05],
      LADDER,
    );
}

/** Eastern changing house at the Mannenweier: a bent building, after a photograph from the south */
export function drawEastBath(site: SouthSite, changingRooms: string): void {
  drawMeasuredShape(site.batch, site.tile, {
    id: HOUSE,
    pick: onlyRoof(site.materials.tileAged),
    metres: 2.6,
  });
  drawWings(site);
  drawMiddle(site);
  drawEntrance(site, changingRooms);
  drawShaftAndLadder(site);
}
