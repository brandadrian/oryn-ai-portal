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
  const [floor, eave, wl] = [FLOOR, EAVE, WIDTH / 2];
  const corner = (i: number): [number, number] => [
    middle + OCTAGON_M * Math.cos(Math.PI / 8 + (i * Math.PI) / 4),
    OCTAGON_M * Math.sin(Math.PI / 8 + (i * Math.PI) / 4),
  ];
  for (const i of [1, 2, 3, 4, 5, 6]) {
    const [first, second] = corner(i);
    const [third, fourth] = corner(i + 1);
    place.quad(
      cream,
      [
        [first, floor, second],
        [third, floor, fourth],
        [third, eave, fourth],
        [first, eave, second],
      ],
      0.7,
      1.5,
    );
  }
  for (const along of [1.6, -2.4])
    for (const sign of [-1, 1]) {
      const deep = sign * (wl + 0.03);
      place.quad(swirl, [
        [along - 0.3, floor + 1.25, deep],
        [along + 0.3, floor + 1.25, deep],
        [along + 0.3, floor + 2.2, deep],
        [along - 0.3, floor + 2.2, deep],
      ]);
      place.box([along, floor + 1.2, deep], [0.72, 0.06, 0.12], 0x45413b);
    }
}

/** Curved slate spire with a flag */
function drawSpire(site: SouthSite, place: HandPlace, slate: Material, middle: number): void {
  for (let j = 1; j < SPIRE_RINGS.length; j++)
    for (let i = 0; i < 8; i++) {
      const [y, radius] = SPIRE_RINGS[j - 1] ?? [0, 0];
      const [top, item] = SPIRE_RINGS[j] ?? [0, 0];
      const first2 = eighth(i);
      const second2 = first2 + Math.PI / 4;
      place.quad(
        slate,
        [
          [middle + radius * Math.cos(first2), y, radius * Math.sin(first2)],
          [middle + radius * Math.cos(second2), y, radius * Math.sin(second2)],
          [middle + item * Math.cos(second2), top, item * Math.sin(second2)],
          [middle + item * Math.cos(first2), top, item * Math.sin(first2)],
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
  const [floor2, half, wl] = [FLOOR, LENGTH / 2, WIDTH / 2];
  place.quad(
    deckAcross,
    [
      [-half - 3.6, floor2, wl + 1.7],
      [half, floor2, wl + 1.7],
      [half, floor2, wl],
      [-half - 3.6, floor2, wl],
    ],
    6,
    0.8,
  );
  place.quad(
    deckAcross,
    [
      [-half - 3.6, floor2, wl],
      [-half, floor2, wl],
      [-half, floor2, -wl],
      [-half - 3.6, floor2, -wl],
    ],
    2,
    1.6,
  );
  place.box(
    [-0.9 - LENGTH / 4, floor2 - 0.12, wl + 1.7],
    [LENGTH / 2 + LENGTH / 2 + 3.6, 0.24, 0.1],
    DECK_EDGE,
  );
  for (let along2 = -half - 3.3; along2 < half; along2 += 2.4)
    place.box([along2, floor2 - 0.9, wl + 1.5], [0.18, 1.6, 0.18], POST_WOOD);
  const middle = place.at(-1.8, 0, wl + 0.85);
  site.water.addDeck(site.tile, [middle[0], middle[2]], [5.5, 0.85], place.turn, floor2);
  place.box([half + 0.03, floor2 + 1, -0.3], [0.08, 2, 0.9], 0x3b302b);
  for (let step = 0; step < 4; step++)
    place.box([half + 0.45, floor2 + 0.15 + step * 0.2, 1], [0.42, 0.18, 0.62], 0xe6bf22);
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
  const [floor3, eave2, half, wl] = [FLOOR, EAVE, LENGTH / 2, WIDTH / 2];
  place.wall(materials.cream, [-half, half], [floor3, eave2], wl);
  place.wall(materials.cream, [-half, half], [floor3, eave2], -wl);
  place.side(materials.cream, half, [floor3, eave2 + 0.2], [-wl, wl]);
  place.triangle(
    materials.cream,
    [
      [half, eave2 + 0.2, -wl],
      [half, eave2 + 0.2, wl],
      [half, 110.5, 0],
    ],
    [0, 0, 1.6, 0, 0.8, 1],
  );
  place.box([0, floor3 + 0.06, 0], [LENGTH + 0.1, 0.24, WIDTH + 0.12], 0xa39f95);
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
  for (const sign2 of [-1, 1]) {
    place.wall(site.materials.mint, [-length / 2, length / 2], [y, y + 2.5], (sign2 * width) / 2);
    place.side(site.materials.mint, (sign2 * length) / 2, [y, y + 2.5], [-width / 2, width / 2]);
    for (const along3 of [-length / 2 + 0.07, 0, length / 2 - 0.07])
      place.box([along3, y + 1.25, sign2 * (width / 2 + 0.03)], [0.14, 2.5, 0.1], BLUE);
    for (const deep2 of [-width / 2 + 0.07, width / 2 - 0.07])
      place.box([sign2 * (length / 2 + 0.03), y + 1.25, deep2], [0.1, 2.5, 0.14], BLUE);
    for (const item2 of [0.12, 0.95, 2.42]) {
      place.box([0, y + item2, sign2 * (width / 2 + 0.03)], [length, 0.13, 0.1], BLUE);
      place.box([sign2 * (length / 2 + 0.03), y + item2, 0], [0.1, 0.13, width], BLUE);
    }
  }
  const front = width / 2 + 0.06;
  place.quad(shopWindow, [
    [-length / 2 + 0.3, y + 1, front],
    [length / 2 - 0.3, y + 1, front],
    [length / 2 - 0.3, y + 2.35, front],
    [-length / 2 + 0.3, y + 2.35, front],
  ]);
  place.box([0, y + 1, width / 2 + 0.25], [length - 0.4, 0.07, 0.5], 0xe9ece8);
  for (const [along4, color] of [
    [-1.6, 0x2b62a8],
    [1.2, 0xd7392f],
  ] as const)
    place.box([along4, y + 0.55, width / 2 + 1.1], [0.6, 1, 0.05], color, 0, 0);
  place.solid(site.tile, [-length / 2, length / 2], [-width / 2, width / 2]);
}
