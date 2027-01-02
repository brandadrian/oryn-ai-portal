// Invented ice cream stand: counter with tubs behind glass, striped roof, name board and a large cone
import type { StationParksContent } from '../../../content/schemas/station-parks';
import { radians } from '../../../domain/city/stand-places';
import type { HandPlace } from '../south/hand-place';
import { colorOf, LEAF, placeOn, POST, type ParkSite } from './park-site';

const HALF = 1.15;
const SIDE = 0.75;
const COUNTER = 1.02;
const EAVE = 2.15;
const RIDGE = 2.55;
const ROOF = { overhang: 0.22, stripes: 9 };
const STEEL = 0xb9bdbd;
const WAFER = 0xc9924e;
const SIGN = { half: 0.95, height: 0.24 };
/** The name is painted eight times as wide as high, `place.wall` shows one picture */
const ONE_PICTURE_M = 99;

type StandLook = StationParksContent['stand'];

function drawCounter(place: HandPlace, ground: number, { colors, goods }: StandLook): void {
  const body = colorOf(colors.body);
  place.box([0, ground + COUNTER / 2, SIDE - 0.06], [2 * HALF, COUNTER, 0.08], body);
  for (const end of [-1, 1])
    place.box([end * (HALF - 0.04), ground + COUNTER / 2, 0], [0.08, COUNTER, 2 * SIDE - 0.12], body);
  place.box([0, ground + 0.2, SIDE - 0.01], [2 * HALF, 0.14, 0.03], colorOf(colors.stripe));
  place.box([0, ground + COUNTER + 0.02, SIDE - 0.14], [2 * HALF + 0.1, 0.05, 0.5], colorOf(colors.counter));
  // Tubs beside the place where the seller hands over, with a scoop of each kind on top
  const step = 0.3;
  for (const [index, { color }] of goods.entries()) {
    const along = -HALF + 0.24 + index * step;
    place.box([along, ground + COUNTER + 0.09, SIDE - 0.16], [0.26, 0.1, 0.3], STEEL);
    place.part(
      LEAF,
      [along, ground + COUNTER + 0.14, SIDE - 0.16],
      [0.23, 0.14, 0.26],
      colorOf(color),
      index,
    );
  }
}

function drawRoof(place: HandPlace, ground: number, { colors }: StandLook): void {
  for (const along of [-1, 1])
    for (const deep of [-1, 1])
      place.part(
        POST,
        [along * (HALF - 0.06), ground + EAVE / 2, deep * (SIDE - 0.06)],
        [0.06, EAVE, 0.06],
        STEEL,
      );
  const width = (2 * (HALF + ROOF.overhang)) / ROOF.stripes;
  for (let stripe = 0; stripe < ROOF.stripes; stripe++) {
    const along = -HALF - ROOF.overhang + (stripe + 0.5) * width;
    const color = colorOf(stripe % 2 ? colors.cloth : colors.stripe);
    for (const side of [-1, 1]) {
      const edge = side * (SIDE + ROOF.overhang);
      // A beam is as deep as it is wide across its direction, so each stripe is one
      place.beam([along, ground + RIDGE, 0], [along, ground + EAVE, edge], [0.03, width], color);
      place.box([along, ground + EAVE - 0.08, edge], [width, 0.17, 0.02], color);
    }
  }
}

function drawCone(place: HandPlace, ground: number, { goods }: StandLook): void {
  const along = HALF - 0.28;
  const foot = ground + COUNTER + 0.05;
  for (const [step, size] of [0.05, 0.08, 0.11, 0.14].entries())
    place.part(POST, [along, foot + 0.05 + step * 0.09, SIDE - 0.14], [size, 0.1, size], WAFER);
  for (const [index, { color }] of goods.entries())
    place.part(
      LEAF,
      [along, foot + 0.45 + index * 0.11, SIDE - 0.14],
      [0.2 - index * 0.03, 0.17, 0.2 - index * 0.03],
      colorOf(color),
      index,
    );
}

export function drawGlaceStand(
  site: ParkSite,
  { at, turn }: StationParksContent['parks'][number]['stand'],
  look: StandLook,
): void {
  const { place, ground } = placeOn(site, at, radians(turn));
  drawCounter(place, ground, look);
  drawRoof(place, ground, look);
  drawCone(place, ground, look);
  const { sign, letters } = look.colors;
  const front = SIDE + ROOF.overhang + 0.03;
  const bottom = ground + EAVE - 0.02;
  place.box(
    [0, bottom + SIGN.height / 2, front - 0.02],
    [2 * SIGN.half + 0.06, SIGN.height + 0.05, 0.03],
    0xf4f1e6,
  );
  place.wall(
    site.tools.kit.signs.get(look.name, sign, letters),
    [-SIGN.half, SIGN.half],
    [bottom, bottom + SIGN.height],
    front,
    ONE_PICTURE_M,
  );
  place.solid(site.tile, [-HALF, HALF], [-SIDE, SIDE]);
}
