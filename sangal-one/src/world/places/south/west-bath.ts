import { BLUE, CONCRETE, RED, drawBathHouse } from './bath-house';
import type { BathPictures } from './bath-pictures';
import type { HandPlace, Local } from './hand-place';
import { drawMeasuredShape, onlyRoof } from './measured-shape';
import { placeAt, type SouthSite } from './site';

const HOUSE = '125066740';
const WATER = 101;
const FLOOR = 103.75;
const EAVE = 107;
const DECK_Y = 101.6;
const DECK_NEAR = -2.1;
const DECK_FAR = -6.9;
const RAILING = 0x9a4a32;
const POST_WOOD = 0x4f4232;
const DARK_PANE = 0x35464c;
const HEAD_WIDTH = 5.4;
const HEAD_LENGTH = 4;
const HEAD_TOP = 109.7;

/** Panels of boards side by side: both ends and the edge to the water, which steps back to the east */
const DECK_PANELS: readonly Local[] = [
  [-10.5, -5, DECK_FAR],
  [-4.96, 0.6, -6.6],
  [0.64, 6.4, -6],
  [6.44, 12.4, -5.5],
];
/** Railings at the edge, in the same way */
const RAILS: readonly Local[] = [
  [-10, -5.6, DECK_FAR],
  [-4.4, -2.9, -6.6],
  [1.4, 6, -6],
  [7, 12, -5.5],
];
/** Steps into the water between two railings */
const STEPS_AT = -1.2;

/** Boards along the jetty on two bearers, with posts in the water */
function drawPanel({ materials }: SouthSite, place: HandPlace, [from, to, edge]: Local): void {
  const y = DECK_Y;
  const deep = DECK_NEAR - edge;
  place.quad(
    materials.deck,
    [
      [from, y, edge],
      [from, y, DECK_NEAR],
      [to, y, DECK_NEAR],
      [to, y, edge],
    ],
    deep / 2.2,
    (to - from) / 2.2,
  );
  const [middle, length] = [(from + to) / 2, to - from];
  place.box([middle, y - 0.09, edge + 0.04], [length, 0.16, 0.08], 0x756d5f);
  place.box([from + 0.04, y - 0.09, (edge + DECK_NEAR) / 2], [0.08, 0.16, deep], 0x756d5f);
  for (const along of [from + 0.4, to - 0.4])
    for (const back of [edge + 0.5, DECK_NEAR - 0.9])
      place.box([along, y - 0.85, back], [0.2, 1.5, 0.2], POST_WOOD);
}

/** Wooden steps with two steel handrails that lead into the water */
function drawBathingSteps(place: HandPlace): void {
  const edge = -6.6;
  for (let step = 0; step < 4; step++)
    place.box([STEPS_AT, DECK_Y - 0.2 - step * 0.22, edge - 0.18 - step * 0.3], [1.3, 0.06, 0.3], 0x7d4a36);
  for (const side of [-0.72, 0.72]) {
    place.box([STEPS_AT + side, DECK_Y + 0.5, edge + 0.1], [0.07, 1, 0.07], RAILING);
    place.beam(
      [STEPS_AT + side, DECK_Y + 1, edge + 0.1],
      [STEPS_AT + side, WATER - 0.1, edge - 1.7],
      [0.06, 0.06],
      0xa9adad,
    );
  }
}

/** Base under the gallery and wide bathing jetty with a slanted edge, railing, ladder and life ring */
function drawJetty(site: SouthSite, place: HandPlace): void {
  const { materials } = site;
  const y = DECK_Y;
  place.wall(materials.rough, [14, -14], [WATER - 0.4, FLOOR - 0.3], -2.1, 3);
  for (const [from, to, edge] of DECK_PANELS) drawPanel(site, place, [from, to, edge]);
  const middle = place.at(1, 0, -4.2);
  site.water.addDeck(site.tile, [middle[0], middle[2]], [11.6, 2.1], place.turn, y);
  for (const [from, to, edge] of RAILS) {
    for (const along of [from, (from + to) / 2, to])
      place.box([along, y + 0.5, edge + 0.1], [0.08, 1, 0.08], RAILING);
    place.beam([from, y + 1, edge + 0.1], [to, y + 1, edge + 0.1], [0.06, 0.06], RAILING);
  }
  place.box([-3.1, y + 1.3, -6.5], [0.06, 2, 0.06], 0xdfe3e3);
  place.part('ring', [-3.1, y + 0.9, -6.62], [0.6, 0.35, 1], 0xe34b3d, Math.PI);
  place.box([-3.1, y + 2, -6.56], [0.5, 0.4, 0.04], 0x2b62a8);
  drawBathingSteps(place);
}

/** Long side of a head building with its gable, s is -1 to the water and 1 to the land */
function drawHeadSide(
  site: SouthSite,
  head: HandPlace,
  [sign2, toLand]: readonly [number, number],
  pictures: BathPictures,
): void {
  const [length, half, eave] = [HEAD_LENGTH, HEAD_WIDTH / 2, EAVE];
  const wall = sign2 * (half - 0.05);
  const sill = sign2 > 0 ? 104 : FLOOR - 0.3;
  head.wall(site.materials.sage, [-length / 2, length / 2], [sill, eave - 0.1], wall);
  head.triangle(
    site.materials.sage,
    [
      [-length / 2, eave - 0.1, wall],
      [length / 2, eave - 0.1, wall],
      [0, HEAD_TOP - 0.15, wall],
    ],
    [0, 0, 2, 0, 1, 1.4],
  );
  const value = wall + sign2 * 0.05;
  for (const along3 of [-length / 2 + 0.07, -0.7, 0.7, length / 2 - 0.07])
    head.box([along3, (sill + eave) / 2, value], [0.15, eave - sill, 0.1], BLUE);
  for (const item of [sill + 0.08, eave - 0.12, (sill + eave) / 2 + 0.5])
    head.box([0, item, value], [length, 0.15, 0.1], BLUE);
  head.box([0, eave + 1.2, value], [0.13, 2.4, 0.1], BLUE);
  for (const item2 of [-1, 1]) {
    head.beam(
      [item2 * 2.55, 106.82, sign2 * (half + 0.62)],
      [0, 109.82, sign2 * (half + 0.62)],
      [0.27, 0.08],
      RED,
    );
    head.beam(
      [item2 * 1.9, eave - 0.9, value],
      [item2 * 1.9, eave - 0.05, sign2 * (half + 0.55)],
      [0.12, 0.12],
      BLUE,
    );
    head.box([item2 * 1.35, sill + 1.5, value], [0.8, 1.1, 0.08], sign2 > 0 ? 0x93ae8c : DARK_PANE);
  }
  if (sign2 > 0) drawEntrance(head, value, toLand > 0, pictures);
}

/** Door with the enamel sign to the land or the irises to the water */
function drawEntrance(head: HandPlace, value: number, isFront: boolean, pictures: BathPictures): void {
  const eave = EAVE;
  const sill = 104;
  head.box([0, sill + 1.05, value + 0.02], [1.2, 2.1, 0.08], 0x1f2624);
  if (isFront) {
    head.wall(pictures.communityBath, [-1, 1], [eave - 0.05, eave + 0.95], value + 0.08, 99);
    head.quad(pictures.communityBath, [
      [-1, eave - 0.05, value + 0.1],
      [1, eave - 0.05, value + 0.1],
      [1, eave + 0.95, value + 0.1],
      [-1, eave + 0.95, value + 0.1],
    ]);
  } else
    head.triangle(
      pictures.iris,
      [
        [-1.75, eave + 0.02, value + 0.07],
        [1.75, eave + 0.02, value + 0.07],
        [0, eave + 2, value + 0.07],
      ],
      [0, 0, 1, 0, 0.5, 1],
    );
}

/** Head buildings with gables to the water and to the land */
function drawHead(
  site: SouthSite,
  [x, z, toLand]: readonly [number, number, number],
  turn: number,
  pictures: BathPictures,
): void {
  const head = placeAt(site, x, z, turn);
  const [length, half] = [HEAD_LENGTH, HEAD_WIDTH / 2];
  for (const sign3 of [-1, 1]) drawHeadSide(site, head, [sign3, toLand], pictures);
  for (const sign4 of [-1, 1]) {
    const along4 = (sign4 * length) / 2;
    head.side(site.materials.sage, along4, [FLOOR - 0.3, EAVE + 0.1], [-half, half]);
    const value2 = along4 + sign4 * 0.05;
    for (const deep of [-half + 0.1, 0, half - 0.1])
      head.box([value2, (FLOOR + EAVE) / 2, deep], [0.1, EAVE - FLOOR, 0.15], BLUE);
    head.box([value2, EAVE - 0.1, 0], [0.1, 0.15, HEAD_WIDTH], BLUE);
    head.box([value2, FLOOR + 1.5, 0], [0.1, 0.13, HEAD_WIDTH], BLUE);
    for (const deep2 of [-1.3, 1.3]) head.box([value2, FLOOR + 2.1, deep2], [0.06, 0.9, 1.1], DARK_PANE);
  }
  for (const sign5 of [-1, 1])
    head.box(
      [sign5 * (length / 2 - 0.25), (FLOOR + WATER) / 2 - 0.6, -half + 0.3],
      [0.45, FLOOR - WATER + 0.8, 0.5],
      CONCRETE,
    );
}

/** White clock on the western head building, facing the gallery */
function drawClock(site: SouthSite, turn: number): void {
  const head = placeAt(site, 601.2, 483.7, turn);
  const y = EAVE - 0.75;
  const [x, , z] = head.at(HEAD_LENGTH / 2 + 0.1, y, 0);
  site.batch.box(
    [x, y - site.tools.groundAt(x, z), z],
    [0.1, 0.8, 0.8],
    0xf4f2ea,
    turn,
    site.tools.shapes.ball,
  );
  head.box([HEAD_LENGTH / 2 + 0.17, y + 0.13, 0], [0.02, 0.28, 0.04], 0x22211f);
  head.box([HEAD_LENGTH / 2 + 0.17, y, 0.09], [0.02, 0.04, 0.2], 0x22211f);
}

/** Enamel sign and framed notices on the wall of the cabins, as on the photo from the gallery */
function drawNotices(site: SouthSite, place: HandPlace, firstAid: string): void {
  const wall = -0.08;
  place.wall(
    site.labels.get(firstAid, '#1f4f8f', '#ffffff'),
    [8.2, 7],
    [FLOOR + 2.24, FLOOR + 2.54],
    wall,
    99,
  );
  for (const along of [4.3, 0, -0.5]) {
    place.box([along, FLOOR + 1.55, wall], [0.4, 0.55, 0.04], RED);
    place.box([along, FLOOR + 1.55, wall - 0.03], [0.32, 0.47, 0.02], 0xf2efe6);
  }
}

/** White rowing boat of the lifeguards beside the jetty */
function drawBoat(place: HandPlace): void {
  const [along, deep, y] = [4, DECK_FAR - 1, WATER + 0.18];
  place.box([along, y - 0.12, deep], [2.6, 0.16, 0.9], 0xe9ece8);
  for (const side of [-1, 1]) {
    place.box([along, y + 0.06, deep + side * 0.5], [2.6, 0.32, 0.08], 0xf4f4f0);
    place.beam(
      [along + 1.3, y + 0.06, deep + side * 0.5],
      [along + 1.9, y + 0.1, deep],
      [0.3, 0.08],
      0xf4f4f0,
    );
  }
  place.box([along - 1.3, y + 0.06, deep], [0.08, 0.32, 1.06], 0xf4f4f0);
  for (const seat of [-0.6, 0.5]) place.box([along + seat, y + 0.1, deep], [0.22, 0.05, 0.95], 0x8a6d49);
}

/** South-western changing house of 1899, the community bath: gallery over the jetty, two head buildings */
export function drawWestBath(site: SouthSite, pictures: BathPictures, firstAid: string): void {
  drawMeasuredShape(site.batch, site.tile, {
    id: HOUSE,
    pick: onlyRoof(site.materials.tileAged),
    metres: 2.6,
  });
  const place = drawBathHouse(site, {
    f: FLOOR,
    e: EAVE,
    lv: WATER,
    n: [0.485, 0.875],
    frame: BLUE,
    board: site.materials.sage,
    sill: 104.2,
    rail: true,
    x: 615.8,
    z: 477,
    L: 27.6,
    W: 3.75,
    tief: 1.9,
    top: 108.1,
    ends: [0, 0],
  });
  drawJetty(site, place);
  drawNotices(site, place, firstAid);
  drawBoat(place);
  drawClock(site, place.turn);
  for (const head of [
    [601.2, 483.7, -1],
    [629.3, 468.2, 1],
  ] as const)
    drawHead(site, head, place.turn, pictures);
}
