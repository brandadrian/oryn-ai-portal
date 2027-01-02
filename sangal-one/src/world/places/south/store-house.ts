import type { Material } from 'three';
import type { BathPictures } from './bath-pictures';
import { BLUE } from './bath-house';
import type { HandPlace } from './hand-place';
import { drawMeasuredShape, onlyRoof } from './measured-shape';
import { placeAt, type SouthSite } from './site';

const STORE_HOUSE = '100300387';
const MILK_HOUSE = '125682255';
const LENGTH = 7.6;
const WIDTH = 3.3;
const FLOOR = 105.75;
const EAVE = 108.85;
const OCTAGON_M = 1.8;
const MOSS_ROOF_BELOW = 111.5;
const IRON = 0x3b3835;
const DECK_EDGE = 0x6f685b;
const POST_WOOD = 0x4f4232;
// prettier-ignore
const SPIRE_RINGS: readonly (readonly [number, number])[] = [
  [108.6, 2.35], [109.1, 1.75], [109.8, 1.2], [110.8, 0.78], [112, 0.45], [113.4, 0.2], [114.2, 0.08],
];

const eighth = (i: number): number => (i * Math.PI) / 4 + Math.PI / 8;

/** Head to the water: five sides of an octagon, and the swirls on the long walls */
function drawHead(place: HandPlace, [cream, swirl]: readonly [Material, Material], middle: number): void {
  const [f, e, wl] = [FLOOR, EAVE, WIDTH / 2];
  const corner = (i: number): [number, number] => [
    middle + OCTAGON_M * Math.cos(Math.PI / 8 + (i * Math.PI) / 4),
    OCTAGON_M * Math.sin(Math.PI / 8 + (i * Math.PI) / 4),
  ];
  for (const i of [1, 2, 3, 4, 5, 6]) {
    const [a, b] = corner(i);
    const [c, d] = corner(i + 1);
    place.quad(cream, [[a, f, b], [c, f, d], [c, e, d], [a, e, b]], 0.7, 1.5);
  }
  for (const u of [1.6, -2.4])
    for (const s of [-1, 1]) {
      const w = s * (wl + 0.03);
      place.quad(swirl, [[u - 0.3, f + 1.25, w], [u + 0.3, f + 1.25, w], [u + 0.3, f + 2.2, w], [u - 0.3, f + 2.2, w]]);
      place.box([u, f + 1.2, w], [0.72, 0.06, 0.12], 0x45413b);
    }
}

/** Curved slate spire with a flag */
function drawSpire(site: SouthSite, place: HandPlace, slate: Material, middle: number): void {
  for (let j = 1; j < SPIRE_RINGS.length; j++)
    for (let i = 0; i < 8; i++) {
      const [y, r] = SPIRE_RINGS[j - 1] ?? [0, 0];
      const [top, q] = SPIRE_RINGS[j] ?? [0, 0];
      const a = eighth(i);
      const b = a + Math.PI / 4;
      place.quad(
        slate,
        [
          [middle + r * Math.cos(a), y, r * Math.sin(a)],
          [middle + r * Math.cos(b), y, r * Math.sin(b)],
          [middle + q * Math.cos(b), top, q * Math.sin(b)],
          [middle + q * Math.cos(a), top, q * Math.sin(a)],
        ],
        1,
        0.6,
      );
    }
  const [x, , z] = place.at(middle, 0, 0);
  const ground = site.tools.groundAt(x, z);
  const { batch } = site;
  batch.box([x, 114.35 - ground, z], [0.3, 0.3, 0.3], IRON, 0, site.tools.shapes.ball);
  batch.box([x, 115 - ground, z], [0.05, 1.5, 0.05], IRON);
  batch.box([x + 0.25, 115.5 - ground, z], [0.5, 0.34, 0.03], 0x4f8a5c);
  batch.box([x + 0.25, 115.62 - ground, z], [0.5, 0.12, 0.035], 0xf2f2ee);
}

/** Deck around it on piles, door and stacked boxes */
function drawDeck(site: SouthSite, place: HandPlace): void {
  const { deckAcross } = site.materials;
  const [f, half, wl] = [FLOOR, LENGTH / 2, WIDTH / 2];
  place.quad(deckAcross, [[-half - 3.6, f, wl + 1.7], [half, f, wl + 1.7], [half, f, wl], [-half - 3.6, f, wl]], 6, 0.8);
  place.quad(deckAcross, [[-half - 3.6, f, wl], [-half, f, wl], [-half, f, -wl], [-half - 3.6, f, -wl]], 2, 1.6);
  place.box([-0.9 - LENGTH / 4, f - 0.12, wl + 1.7], [LENGTH / 2 + LENGTH / 2 + 3.6, 0.24, 0.1], DECK_EDGE);
  for (let u = -half - 3.3; u < half; u += 2.4) place.box([u, f - 0.9, wl + 1.5], [0.18, 1.6, 0.18], POST_WOOD);
  const middle = place.at(-1.8, 0, wl + 0.85);
  site.water.addDeck(site.tile, [middle[0], middle[2]], [5.5, 0.85], place.turn, f);
  place.box([half + 0.03, f + 1, -0.3], [0.08, 2, 0.9], 0x3b302b);
  for (let k = 0; k < 4; k++) place.box([half + 0.45, f + 0.15 + k * 0.2, 1], [0.42, 0.18, 0.62], 0xe6bf22);
  place.solid(site.tile, [-half - 2, half], [-wl, wl]);
}

/** Store house with a turret at the Buebenweier: cream boards with cover strips, curved slate spire with a flag */
export function drawStoreHouse(site: SouthSite, pictures: BathPictures): void {
  const { materials } = site;
  drawMeasuredShape(site.batch, site.tile, {
    id: STORE_HOUSE,
    pick: (corners, _normal, isRoof) =>
      isRoof && Math.max(...corners.map((corner) => corner[1])) < MOSS_ROOF_BELOW ? materials.tileMoss : null,
  });
  // u to the west, w to the north-west, to the pond
  const place = placeAt(site, 746.9, 343.9, Math.atan2(-0.5, -0.87));
  const [f, e, half, wl] = [FLOOR, EAVE, LENGTH / 2, WIDTH / 2];
  place.wall(materials.cream, [-half, half], [f, e], wl);
  place.wall(materials.cream, [-half, half], [f, e], -wl);
  place.side(materials.cream, half, [f, e + 0.2], [-wl, wl]);
  place.triangle(materials.cream, [[half, e + 0.2, -wl], [half, e + 0.2, wl], [half, 110.5, 0]], [0, 0, 1.6, 0, 0.8, 1]);
  place.box([0, f + 0.06, 0], [LENGTH + 0.1, 0.24, WIDTH + 0.12], 0xa39f95);
  const middle = -half - 0.35;
  drawHead(place, [materials.cream, pictures.swirl], middle);
  drawSpire(site, place, pictures.slate, middle);
  drawDeck(site, place);
}

/** Milchhüsli: kiosk with a steep, mossy roof */
export function drawMilkHouse(site: SouthSite, shopWindow: Material): void {
  drawMeasuredShape(site.batch, site.tile, { id: MILK_HOUSE, pick: onlyRoof(site.materials.tileMoss) });
  const place = placeAt(site, 725.3, 340.7, -1.05);
  const y = site.tools.groundAt(725.3, 340.7) + 0.1;
  const [length, width] = [4.7, 3.5];
  for (const s of [-1, 1]) {
    place.wall(site.materials.mint, [-length / 2, length / 2], [y, y + 2.5], (s * width) / 2);
    place.side(site.materials.mint, (s * length) / 2, [y, y + 2.5], [-width / 2, width / 2]);
    for (const u of [-length / 2 + 0.07, 0, length / 2 - 0.07]) place.box([u, y + 1.25, s * (width / 2 + 0.03)], [0.14, 2.5, 0.1], BLUE);
    for (const w of [-width / 2 + 0.07, width / 2 - 0.07]) place.box([s * (length / 2 + 0.03), y + 1.25, w], [0.1, 2.5, 0.14], BLUE);
    for (const q of [0.12, 0.95, 2.42]) {
      place.box([0, y + q, s * (width / 2 + 0.03)], [length, 0.13, 0.1], BLUE);
      place.box([s * (length / 2 + 0.03), y + q, 0], [0.1, 0.13, width], BLUE);
    }
  }
  const front = width / 2 + 0.06;
  place.quad(shopWindow, [[-length / 2 + 0.3, y + 1, front], [length / 2 - 0.3, y + 1, front], [length / 2 - 0.3, y + 2.35, front], [-length / 2 + 0.3, y + 2.35, front]]);
  place.box([0, y + 1, width / 2 + 0.25], [length - 0.4, 0.07, 0.5], 0xe9ece8);
  for (const [u, color] of [
    [-1.6, 0x2b62a8],
    [1.2, 0xd7392f],
  ] as const)
    place.box([u, y + 0.55, width / 2 + 1.1], [0.6, 1, 0.05], color, 0, 0);
  place.solid(site.tile, [-length / 2, length / 2], [-width / 2, width / 2]);
}
