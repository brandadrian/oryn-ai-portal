import type { FaceLine } from './market-face';
import { PhotoFront } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { evenly } from './photo-trim';
import { drawRailing, drawWindows } from './photo-windows';

const ORANGE = '#f0561e';
const METAL = 0xaab0b3;
const DARK = 0x3a3430;
const GLASS = 0xc9d4dc;
const SIGN_FONT = 'bold 66px Arial';
const BLIND = 0xc9cdcf;

/** The metal building reaches around the corner into the Brühlgasse */
const METAL_WINGS: { line: FaceLine; units: number; base: number }[] = [
  { line: [9.8, -192.4, -1.4, -192], units: 1, base: -3.05 },
  { line: [18.7, -153.4, 9.8, -192.4], units: 4, base: -2.6 },
];

function drawPlasterShops(front: PhotoFront): void {
  front.box([497, 972], [931, 985], 0.05, 0xb0aea5);
  front.shop([533, 612], [936, 983], 1, { mullions: 4 });
  for (const [left, right, look] of [
    [633, 682, 4],
    [691, 738, 0],
    [748, 797, 0],
    [808, 914, 2],
    [920, 965, 1],
  ] as const)
    front.shop([left, right], [936, 979], look, { mullions: 2 });
  front.part([front.across(566), front.up(926), 0.95], [7, 0.08, 1.8], 0x5d7f78);
  for (const column of [535, 600])
    front.face.rod(
      [front.across(column), front.up(905), 0.1],
      [front.across(column), front.up(925), 1.7],
      0.03,
      0x3a3f43,
    );
}

/** Plaster building of Coop City */
function drawPlasterBuilding(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [-1.4, -192.45, -26.2, -191.5],
    base: -3.1,
    eave: 14.8,
    photo: [497, 972, 985, 628],
  });
  const stone = 0xa9a8a1;
  for (const rows of [
    [650, 675],
    [711, 738],
    [774, 801],
    [838, 864],
  ] as const)
    drawWindows(front, [evenly(552, 917, 6), 44], rows, stone, { bars: 2, out: 0.02, sash: 0xe3e2dc });
  for (const row of [692, 757, 821]) drawRailing(front, [893, 966], [row - 15, row], 1, 0x5e6365);
  front.band([868, 931], 0.1, 0xb9b7ae);
  for (let i = 1; i < 12; i++) front.box([497 + i * 40, 498 + i * 40], [868, 931], 0.12, 0x9d9b92);
  drawPlasterShops(front);
  front.sign({ text: 'coop city', color: ORANGE, font: SIGN_FONT }, [578, 888], 1.55, 0.18);
  front.sign({ text: 'coop city', color: ORANGE }, [665, 918], 0.7, 0.16);
  front.part([0, front.height + 0.1, 0.15], [front.length, 0.35, 0.5], 0xcfcdc4);
}

function drawMetalWindows(front: PhotoFront, units: number): void {
  const look = { bars: 0, sash: DARK, out: 0.02, glass: GLASS };
  for (const rows of [
    [28, 92],
    [150, 220],
  ] as const)
    for (let i = 0; i < units * 6; i++) {
      const column = (i + 0.5) * 69.2;
      drawWindows(front, [[column + 7], 44], rows, DARK, look);
      front.box([column - 28, column - 16], rows, 0.08, BLIND);
    }
  for (let i = 0; i < units * 3; i++) {
    const column = (i + 0.5) * 138.3;
    drawWindows(front, [[column + 7], 110], [276, 352], DARK, look);
    front.box([column - 64, column - 52], [276, 352], 0.08, BLIND);
    front.shop([column - 62, column + 62], [438, 542], i % 3 === 1 ? 4 : 1, { color: 0x5a5f62 });
  }
}

function drawMetalWing(kit: PhotoKit, { line, units, base }: (typeof METAL_WINGS)[number]): void {
  const width = units * 415;
  const front = new PhotoFront(kit, { line, base, eave: 12.75, photo: [0, width, 565, 0] });
  drawMetalWindows(front, units);
  for (let i = 0; i <= units * 3; i++) front.box([i * 138.3 - 5, i * 138.3 + 5], [8, 545], 0.17, METAL);
  for (let i = 0; i < units * 3; i++)
    front.box([(i + 0.5) * 138.3 - 4, (i + 0.5) * 138.3 + 4], [8, 228], 0.14, METAL);
  for (const row of [12, 98, 142, 226, 270, 358, 432]) front.band([row - 4, row + 4], 0.15, METAL);
  front.box([0, width], [545, 565], 0.15, 0x55595b);
  front.sign(
    { text: 'coop city', color: ORANGE, font: SIGN_FONT },
    [units > 1 ? width - 170 : 210, 396],
    1.2,
    0.22,
  );
}

/** Bohl 6: Coop City, a plaster building and a metal building */
export function drawBohl6(kit: PhotoKit): void {
  drawPlasterBuilding(kit);
  for (const wing of METAL_WINGS) drawMetalWing(kit, wing);
}
