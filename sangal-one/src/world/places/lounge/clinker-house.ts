import type { Material } from 'three';
import type { Span } from '../../building-kit/masonry/wall-surface';
import { createFront, drawGlazing, openingOf, type HandFront, type WindowLook } from './hand-front';
import type { BankLetters } from './markings';
import type { LoungeSite } from './site';
import { drawShell, type LoungeWall } from './wall-edge';

// Heights in metres above the square. The streets behind the house are up to four metres higher.
const SHOP: Span = [0.1, 4];
const FLOORS = 5;
const FIRST = 5.05;
const FLOOR_M = 3.45;
const WINDOW_TALL_M = 2.5;

const HIDDEN_WALL = 2;
const SMALLEST_M = 4;
const DEPTH_M = 0.45;
const SHOP_DEPTH_M = 0.7;
const SINK_M = 0.8;
const EDGE_M = 1;
const PIER_M = 0.78;
const WIDE_M = 2.3;
const NARROW_M = 1.3;
const SHUTTER_M = 0.34;
/** The flat bricks are six centimetres high, so their picture shows only two metres */
const PICTURE_M = 2;
const SEED = 810;

const WOOD = 0x8a5a34;
const BRONZE = 0x3a322b;
const WARM_GLASS = 0xe6e3d8;
const WARM_LIGHT = 0xffdf9a;
const FRAME: WindowLook = { out: -DEPTH_M, frame: BRONZE, frameWidth: 0.07, glass: WARM_GLASS };

const isHidden = (wall: LoungeWall): boolean => ((wall[7] ?? 0) & HIDDEN_WALL) !== 0;
/** The front with the longest shop windows looks at the square */
const isAtSquare = ([x = 0, z = 0]: LoungeWall): boolean => Math.hypot(x + 236.8, z - 324.2) < 1;
const isAtStreet = ([x = 0, z = 0]: LoungeWall): boolean => Math.hypot(x + 227, z - 335.8) < 1;
/** The public stairs climb along the walls that run to the south-east */
const isAtStairs = ([x = 0, z = 0]: LoungeWall): boolean =>
  Math.hypot(x + 253.1, z - 337.6) < 1 || Math.hypot(x + 247.8, z - 345.2) < 1;

/** Wide and narrow windows in turn. Every floor starts with the other one, like a weave. */
function windowsOf(length: number, floor: number): Span[] {
  const spans: Span[] = [];
  const room = length - 2 * EDGE_M + PIER_M;
  const pair = WIDE_M + NARROW_M + 2 * PIER_M;
  const pairs = Math.max(1, Math.round(room / pair));
  const scale = room / (pairs * pair);
  let along = EDGE_M;
  for (let i = 0; i < pairs * 2; i++) {
    const width = (i + floor) % 2 ? NARROW_M : WIDE_M;
    spans.push([along, along + (width + PIER_M) * scale - PIER_M]);
    along += (width + PIER_M) * scale;
  }
  return spans;
}

function drawWindow(front: HandFront, along: Span, up: Span, isWoodLeft: boolean): void {
  const { mason } = front;
  drawGlazing(front, [along, up], FRAME);
  const middle = isWoodLeft ? along[0] + SHUTTER_M / 2 : along[1] - SHUTTER_M / 2;
  mason.part('trim', [middle, (up[0] + up[1]) / 2, -DEPTH_M + 0.14], [SHUTTER_M, up[1] - up[0], 0.12], WOOD);
}

/** Bricks with gaps between the windows of a pair, light shines through them */
function drawPerforated({ near }: HandFront, windows: readonly Span[], up: Span, material: Material): void {
  const bricks = near.with(material);
  for (let i = 0; i + 1 < windows.length; i += 2)
    bricks.face([windows[i]?.[1] ?? 0, windows[i + 1]?.[0] ?? 0], up, 0.006);
}

/** Glass of the ground floor, deep under the bricks */
function drawShop(front: HandFront, { from, to }: { from: number; to: number }): void {
  const { mason } = front;
  const count = Math.round((to - from) / 2.3);
  const width = (to - from) / count;
  for (let i = 0; i < count; i++)
    drawGlazing(front, [[from + i * width, from + (i + 1) * width], SHOP], { ...FRAME, out: -SHOP_DEPTH_M });
  mason.face([from, to], [-SINK_M, SHOP[0]], -SHOP_DEPTH_M + 0.01);
}

/** Box of glass that stands out of the wall on the stairs */
function drawBoxWindow({ mason, near }: HandFront, along: Span, up: Span): void {
  const out = 0.42;
  const [middle, height] = [(along[0] + along[1]) / 2, (up[0] + up[1]) / 2];
  const [width, tall] = [along[1] - along[0], up[1] - up[0]];
  mason.part('part', [middle, height, out - 0.03], [width, tall, out], WARM_LIGHT);
  mason.part('pane', [middle, height, out], [width - 0.16, tall - 0.16, 1], WARM_LIGHT);
  for (const edge of up)
    near.part('trim', [middle, edge, out + 0.03], [width + 0.08, 0.09, out + 0.03], BRONZE);
  for (const edge of along) near.part('trim', [edge, height, out + 0.03], [0.08, tall, out + 0.03], BRONZE);
}

interface ClinkerLook {
  /** Height of the square, all floors count from it */
  square: number;
  seed: number;
}

function drawClinkerFront(site: LoungeSite, wall: LoungeWall, { square, seed }: ClinkerLook): HandFront {
  const { clinker, perforatedClinker } = site.surfaces;
  const look = { material: clinker, seed, pictureWidth: PICTURE_M, foot: square };
  const front = createFront(site, wall, look);
  const { mason, length, height } = front;
  const ground = (wall[4] ?? square) - square;
  const floors =
    length < SMALLEST_M || isAtStairs(wall)
      ? []
      : Array.from({ length: FLOORS }, (_, floor) => ({
          windows: windowsOf(length, floor),
          up: [FIRST + floor * FLOOR_M, FIRST + floor * FLOOR_M + WINDOW_TALL_M] as const,
        }));
  const openings = floors.flatMap(({ windows, up }) => windows.map((along) => openingOf(along, up, DEPTH_M)));
  const shop = { from: 0.7, to: length - 0.7 };
  if (isAtSquare(wall)) openings.push(openingOf([shop.from, shop.to], [-SINK_M, SHOP[1]], SHOP_DEPTH_M));
  mason.wall([0, length], [ground - SINK_M, height], openings);
  for (const [floor, { windows, up }] of floors.entries()) {
    for (const [i, along] of windows.entries()) drawWindow(front, along, up, (i + floor) % 2 === 0);
    drawPerforated(front, windows, up, perforatedClinker);
  }
  if (isAtSquare(wall)) drawShop(front, shop);
  if (isAtStairs(wall))
    for (let floor = 0; floor < FLOORS; floor++) {
      const middle = length / 2 + (floor % 2 ? 0.5 : -0.5);
      drawBoxWindow(
        front,
        [middle - 0.95, middle + 0.95],
        [FIRST + floor * FLOOR_M, FIRST + floor * FLOOR_M + 2.2],
      );
    }
  return front;
}

/** Entrance at the square with the name over it */
function drawEntrance({ mason, near, length }: HandFront, sign: Material): void {
  const middle = length - 5.2;
  const out = -SHOP_DEPTH_M + 0.3;
  mason.part('part', [middle, 2.9, out + 0.6], [3.2, 0.16, 1.2], BRONZE);
  for (const side of [-1, 1]) mason.part('part', [middle + side * 1.5, 1.2, out], [0.16, 3.4, 0.3], BRONZE);
  near.part('trim', [middle, 1.3, out - 0.12], [0.1, 2.9, 0.08], BRONZE);
  mason.with(sign).picture([middle - 1.5, middle + 1.5], [4.12, 4.5], 0.03);
}

/** Raiffeisenplatz 8: dark house of long flat bricks with woven windows */
export function drawClinkerHouse(site: LoungeSite, letters: BankLetters): void {
  const { batch, tile, surfaces, place } = site;
  const { clinker, bankSign } = place.buildings;
  const materials: [Material, Material] = [surfaces.clinker, surfaces.flatRoof];
  const walls = drawShell(batch, tile, clinker, materials, (wall) => !isHidden(wall));
  const square = walls.find(isAtSquare)?.[4] ?? 0;
  for (const [i, wall] of walls.entries()) {
    if (isHidden(wall)) {
      drawTopStorey(site, wall);
      continue;
    }
    const front = drawClinkerFront(site, wall, { square, seed: SEED + i });
    if (isAtSquare(wall)) drawEntrance(front, letters.get(bankSign));
    if (isAtStreet(wall))
      front.mason.with(letters.get(bankSign, true)).picture([0.2, 0.85], [17.2, 21.6], 0.05);
  }
}

/** Ribbon of windows on the set-back storey */
function drawTopStorey(site: LoungeSite, wall: LoungeWall): void {
  const front = createFront(site, wall, { material: site.surfaces.clinker, seed: SEED });
  const count = Math.round((front.length - 1.6) / 2.4);
  for (let i = 0; i < count; i++) {
    const from = 0.8 + i * 2.4;
    drawGlazing(
      front,
      [
        [from, from + 2.2],
        [0.6, 2.4],
      ],
      { ...FRAME, out: 0.02 },
    );
  }
}
