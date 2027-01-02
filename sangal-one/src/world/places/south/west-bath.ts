import { BLUE, CONCRETE, RED, drawBathHouse } from './bath-house';
import type { BathPictures } from './bath-pictures';
import type { HandPlace } from './hand-place';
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

/** Base under the gallery and wide bathing jetty with a slanted edge, railing, ladder and life ring */
function drawJetty(site: SouthSite, place: HandPlace): void {
  const { materials } = site;
  const [y, near, far] = [DECK_Y, DECK_NEAR, DECK_FAR];
  place.wall(materials.rough, [14, -14], [WATER - 0.4, FLOOR - 0.3], -2.1, 3);
  place.quad(materials.deck, [[11, y, far + 1.8], [-9, y, far], [-12, y, near], [13, y, near]], 9, 2.2);
  place.beam([11, y - 0.12, far + 1.8], [-9, y - 0.12, far], [0.24, 0.12], 0x756d5f);
  for (let u = -8; u <= 11; u += 3.1) place.box([u, y - 0.8, far + 1 + (u + 8) * 0.09], [0.2, 1.4, 0.2], POST_WOOD);
  const middle = place.at(1, 0, (near + far) / 2 + 0.3);
  site.water.addDeck(site.tile, [middle[0], middle[2]], [11.6, 2.1], place.turn, y);
  for (const u of [-9, -6, -3, 2, 5, 8]) place.box([u, y + 0.5, far + 0.12 + (u + 9) * 0.09], [0.08, 1, 0.08], RAILING);
  place.beam([-9, y + 1, far + 0.12], [-3, y + 1, far + 0.66], [0.06, 0.06], RAILING);
  place.beam([2, y + 1, far + 1.11], [8, y + 1, far + 1.65], [0.06, 0.06], RAILING);
  place.box([-3.1, y + 1.3, far + 0.66], [0.06, 2, 0.06], 0xdfe3e3);
  place.part('ring', [-3.1, y + 0.9, far + 0.5], [0.6, 0.35, 1], 0xe34b3d, Math.PI);
  place.box([-3.1, y + 2, far + 0.6], [0.5, 0.4, 0.04], 0x2b62a8);
  for (const s of [-1, 1]) place.box([-1 + s * 0.35, y - 0.1, far + 0.5], [0.05, 2.2, 0.05], 0xb9bdbd);
}

/** Long side of a head building with its gable, s is -1 to the water and 1 to the land */
function drawHeadSide(site: SouthSite, head: HandPlace, [s, toLand]: readonly [number, number], pictures: BathPictures): void {
  const [length, half, e] = [HEAD_LENGTH, HEAD_WIDTH / 2, EAVE];
  const wall = s * (half - 0.05);
  const sill = s > 0 ? 104 : FLOOR - 0.3;
  head.wall(site.materials.sage, [-length / 2, length / 2], [sill, e - 0.1], wall);
  head.triangle(site.materials.sage, [[-length / 2, e - 0.1, wall], [length / 2, e - 0.1, wall], [0, HEAD_TOP - 0.15, wall]], [0, 0, 2, 0, 1, 1.4]);
  const v = wall + s * 0.05;
  for (const u of [-length / 2 + 0.07, -0.7, 0.7, length / 2 - 0.07]) head.box([u, (sill + e) / 2, v], [0.15, e - sill, 0.1], BLUE);
  for (const q of [sill + 0.08, e - 0.12, (sill + e) / 2 + 0.5]) head.box([0, q, v], [length, 0.15, 0.1], BLUE);
  head.box([0, e + 1.2, v], [0.13, 2.4, 0.1], BLUE);
  for (const q of [-1, 1]) {
    head.beam([q * 2.55, 106.82, s * (half + 0.62)], [0, 109.82, s * (half + 0.62)], [0.27, 0.08], RED);
    head.beam([q * 1.9, e - 0.9, v], [q * 1.9, e - 0.05, s * (half + 0.55)], [0.12, 0.12], BLUE);
    head.box([q * 1.35, sill + 1.5, v], [0.8, 1.1, 0.08], s > 0 ? 0x93ae8c : DARK_PANE);
  }
  if (s < 0) return;
  head.box([0, sill + 1.05, v + 0.02], [1.2, 2.1, 0.08], 0x1f2624);
  if (toLand > 0) {
    head.wall(pictures.communityBath, [-1, 1], [e - 0.05, e + 0.95], v + 0.08, 99);
    head.quad(pictures.communityBath, [[-1, e - 0.05, v + 0.1], [1, e - 0.05, v + 0.1], [1, e + 0.95, v + 0.1], [-1, e + 0.95, v + 0.1]]);
  } else
    head.triangle(pictures.iris, [[-1.75, e + 0.02, v + 0.07], [1.75, e + 0.02, v + 0.07], [0, e + 2, v + 0.07]], [0, 0, 1, 0, 0.5, 1]);
}

/** Head buildings with gables to the water and to the land */
function drawHead(site: SouthSite, [x, z, toLand]: readonly [number, number, number], turn: number, pictures: BathPictures): void {
  const head = placeAt(site, x, z, turn);
  const [length, half] = [HEAD_LENGTH, HEAD_WIDTH / 2];
  for (const s of [-1, 1]) drawHeadSide(site, head, [s, toLand], pictures);
  for (const s of [-1, 1]) {
    const u = (s * length) / 2;
    head.side(site.materials.sage, u, [FLOOR - 0.3, EAVE + 0.1], [-half, half]);
    const v = u + s * 0.05;
    for (const w of [-half + 0.1, 0, half - 0.1]) head.box([v, (FLOOR + EAVE) / 2, w], [0.1, EAVE - FLOOR, 0.15], BLUE);
    head.box([v, EAVE - 0.1, 0], [0.1, 0.15, HEAD_WIDTH], BLUE);
    head.box([v, FLOOR + 1.5, 0], [0.1, 0.13, HEAD_WIDTH], BLUE);
    for (const w of [-1.3, 1.3]) head.box([v, FLOOR + 2.1, w], [0.06, 0.9, 1.1], DARK_PANE);
  }
  for (const s of [-1, 1])
    head.box([s * (length / 2 - 0.25), (FLOOR + WATER) / 2 - 0.6, -half + 0.3], [0.45, FLOOR - WATER + 0.8, 0.5], CONCRETE);
}

/** South-western changing house of 1899, the community bath: gallery over the jetty, two head buildings */
export function drawWestBath(site: SouthSite, pictures: BathPictures): void {
  drawMeasuredShape(site.batch, site.tile, { id: HOUSE, pick: onlyRoof(site.materials.tile), metres: 2.6 });
  const place = drawBathHouse(site, {
    f: FLOOR, e: EAVE, lv: WATER, n: [0.485, 0.875], frame: BLUE, board: site.materials.sage, sill: 104.2, rail: true,
    x: 615.8, z: 477, L: 27.6, W: 3.75, tief: 1.9, top: 108.1, ends: [0, 0],
  });
  drawJetty(site, place);
  for (const head of [
    [601.2, 483.7, -1],
    [629.3, 468.2, 1],
  ] as const)
    drawHead(site, head, place.turn, pictures);
}
