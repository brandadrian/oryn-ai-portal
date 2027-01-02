// Things at the ponds at their places on the aerial photo (FR-110): diving boards, low walls, decks, floats, playground
import type { PondThings } from '../../../content/schemas/south';
import type { Context } from '../../rendering/canvas-texture';
import type { HandPlace } from './hand-place';
import { placeAt, type SouthSite } from './site';
import type { SouthTile } from './south-tile';

type Spot = readonly [number, number];

const CONCRETE = 0xa9a59a;
const STEEL = 0xb4b8b8;
const WOOD = 0x9c8f7c;
const BOARD = 0xe6e3d6;
const FLOATS = [0xe9e6da, 0x3f6f9f];
const SLIDE = 0xe8b526;
const ROPE_WOOD = 0x7b5b3d;
const PAVING = '#b3afa4';
const SAND = '#cdb88c';
const DECK_ABOVE_WATER_M = 0.42;

/** Turn of a place whose u looks from one spot to the other */
const turnTo = ([x, z]: Spot, [toX, toZ]: Spot): number => Math.atan2(-(toZ - z), toX - x);

const middleOf = ([x, z]: Spot, [toX, toZ]: Spot): Spot => [(x + toX) / 2, (z + toZ) / 2];

const isOnTile = ({ cx, cz }: SouthTile, [x, z]: Spot): boolean =>
  Math.abs(x - cx) < 100 && Math.abs(z - cz) < 100;

/** Level of the water at a place, null on land */
const levelAt = ({ tile, water }: SouthSite, [x, z]: Spot): number | null =>
  tile.water?.find((pond) => water.isInside(pond, x, z, 0))?.level ?? null;

/** Boards and handrails on a stand, a ladder leads up from behind */
function drawBoard(site: SouthSite, { at, toward, height }: PondThings['boards'][number]): void {
  const place = placeAt(site, at[0], at[1], turnTo(at, toward));
  const level = levelAt(site, at);
  const ground = level === null ? site.tools.groundAt(...at) : level + DECK_ABOVE_WATER_M;
  const top = ground + height;
  const back = height > 2 ? 1.6 : 1;
  place.box([-back / 2, ground + 0.1, 0], [back + 0.5, 0.3, 1.1], CONCRETE);
  for (const along of [-back, 0])
    for (const side of [-0.42, 0.42]) {
      place.box([along, ground + height / 2, side], [0.09, height, 0.09], STEEL);
      place.box([along, top + 0.5, side], [0.06, 1, 0.06], STEEL);
    }
  for (const side of [-0.42, 0.42]) {
    place.box([-back / 2, top + 0.98, side], [back, 0.06, 0.06], STEEL);
    place.box([-back / 2, top + 0.5, side], [back, 0.04, 0.04], STEEL);
  }
  place.box([-back / 2, top - 0.06, 0], [back, 0.1, 0.84], WOOD);
  place.box([1.1, top, 0], [3.4, 0.07, 0.5], BOARD);
  drawLadder(place, [-back - 0.1, ground, top], 0.5);
  place.solid(site.tile, [-back - 0.2, 0.2], [-0.5, 0.5]);
}

/** Leans against the stand, one rung every 28 cm */
function drawLadder(place: HandPlace, [along, from, to]: readonly number[], width: number): void {
  const [foot, low, high] = [along ?? 0, from ?? 0, to ?? 0];
  const lean = (high - low) * 0.25;
  for (const side of [-width / 2, width / 2])
    place.beam([foot - lean, low, side], [foot, high + 0.05, side], [0.06, 0.06], STEEL);
  const rungs = Math.round((high - low) / 0.28);
  for (let rung = 1; rung < rungs; rung++) {
    const share = rung / rungs;
    place.box([foot - lean * (1 - share), low + (high - low) * share, 0], [0.05, 0.05, width], STEEL);
  }
}

/** Narrow concrete wall in the water that can be walked on */
function drawWall(site: SouthSite, { from, to, width }: PondThings['walls'][number]): void {
  const middle = middleOf(from, to);
  const level = levelAt(site, middle);
  if (level === null) return;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const place = placeAt(site, middle[0], middle[1], turnTo(from, to));
  const top = level + 0.3;
  place.wall(site.materials.rough, [length / 2, -length / 2], [level - 0.8, top], -width / 2);
  place.wall(site.materials.rough, [-length / 2, length / 2], [level - 0.8, top], width / 2);
  for (const end of [-1, 1])
    place.box([end * (length / 2 - 0.05), level - 0.25, 0], [0.1, 1.1, width], CONCRETE);
  place.box([0, top - 0.04, 0], [length, 0.1, width + 0.06], CONCRETE);
  site.water.addDeck(site.tile, middle, [length / 2 + 0.4, width / 2], place.turn, top);
}

/** Wooden deck on the lawn or just above the water */
function drawDeck(site: SouthSite, { at, turn, size: [length, width] }: PondThings['decks'][number]): void {
  const level = levelAt(site, at);
  const top = level === null ? site.tools.groundAt(...at) + 0.3 : level + DECK_ABOVE_WATER_M;
  const place = placeAt(site, at[0], at[1], turn);
  const [half, deep] = [length / 2, width / 2];
  place.quad(
    site.materials.deck,
    [
      [-half, top, deep],
      [half, top, deep],
      [half, top, -deep],
      [-half, top, -deep],
    ],
    length / 2.2,
    width / 2.2,
  );
  for (const side of [-deep, deep]) place.box([0, top - 0.1, side], [length, 0.18, 0.06], WOOD);
  for (const side of [-half, half]) place.box([side, top - 0.1, 0], [0.06, 0.18, width], WOOD);
  for (const along of [-half + 0.2, half - 0.2])
    for (const side of [-deep + 0.2, deep - 0.2])
      place.box([along, top - 0.7, side], [0.14, 1.2, 0.14], ROPE_WOOD);
  if (level !== null) site.water.addDeck(site.tile, at, [half, deep], turn, top);
}

/** Rope with floats that closes off a part of the water */
function drawFloats(site: SouthSite, line: PondThings['floats'][number]): void {
  const [first, second] = line;
  const level = first && second && levelAt(site, middleOf(first, second));
  if (!level) return;
  for (const [i, to] of line.entries()) {
    const from = line[i - 1];
    if (!from) continue;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const place = placeAt(site, from[0], from[1], turnTo(from, to));
    place.box([length / 2, level + 0.02, 0], [length, 0.04, 0.04], 0xd9d4c4);
    for (let along = 0.6, count = 0; along < length; along += 1.5, count++)
      place.box([along, level + 0.05, 0], [0.5, 0.18, 0.18], FLOATS[count % 2] ?? 0xe9e6da);
  }
}

/** Yellow slide into the water with its ladder */
function drawSlide(site: SouthSite, { at, toward }: PondThings['slides'][number]): void {
  const level = levelAt(site, at) ?? site.tools.groundAt(...at);
  const place = placeAt(site, at[0], at[1], turnTo(at, toward));
  const float = level + 0.25;
  place.box([0.4, level + 0.1, 0], [3.4, 0.35, 1.9], SLIDE);
  drawLadder(place, [-0.5, float, float + 1.9], 0.5);
  // Steep above, flat at the end
  const line = [
    [-0.4, 1.9],
    [0.5, 1.5],
    [1.5, 0.75],
    [2.5, 0.3],
    [3.2, 0.2],
  ];
  line.slice(1).forEach(([along = 0, up = 0], i) => {
    const [before = 0, above = 0] = line[i] ?? [];
    place.beam([before, float + above, 0], [along, float + up, 0], [0.08, 0.6], SLIDE);
    for (const side of [-0.32, 0.32])
      place.beam([before, float + above + 0.14, side], [along, float + up + 0.14, side], [0.26, 0.06], SLIDE);
  });
  for (const side of [-0.3, 0.3]) place.box([-0.45, float + 0.95, side], [0.09, 1.9, 0.09], STEEL);
}

/** Swings and a climbing house with a slide on sand */
function drawPlayground(site: SouthSite, { at, turn }: PondThings['playgrounds'][number]): void {
  const place = placeAt(site, at[0], at[1], turn);
  const y = site.tools.groundAt(...at);
  for (const along of [-7, -3]) {
    for (const side of [-1, 1]) place.beam([along, y, side], [along, y + 2.4, 0], [0.12, 0.12], ROPE_WOOD);
    place.solid(site.tile, [along - 0.1, along + 0.1], [-1, 1]);
  }
  place.box([-5, y + 2.4, 0], [4.3, 0.14, 0.14], ROPE_WOOD);
  for (const along of [-6, -4]) {
    for (const side of [-0.22, 0.22]) place.box([along + side, y + 1.45, 0], [0.025, 1.9, 0.025], 0x4a4a48);
    place.box([along, y + 0.5, 0], [0.5, 0.05, 0.22], 0x2e2e2c);
  }
  for (const along of [2, 3.6])
    for (const side of [-0.8, 0.8]) place.box([along, y + 1.3, side], [0.13, 2.6, 0.13], ROPE_WOOD);
  place.box([2.8, y + 1.3, 0], [1.7, 0.1, 1.7], WOOD);
  for (const side of [-0.5, 0.5])
    place.beam([2.8, y + 3.1, 0], [2.8, y + 2.55, side * 2], [0.06, 1.9], 0xa93a30);
  place.beam([3.6, y + 1.35, 0], [6, y + 0.3, 0], [0.06, 0.6], SLIDE);
  drawLadder(place, [1.9, y, y + 1.3], 0.6);
  place.solid(site.tile, [1.9, 3.7], [-0.9, 0.9]);
}

/** Draws the things whose place lies on the tile of the site */
export function drawPondThings(site: SouthSite, things: PondThings): void {
  const drawHere = <Thing>(
    list: readonly Thing[],
    placeOf: (thing: Thing) => Spot | undefined,
    draw: (own: SouthSite, thing: Thing) => void,
  ): void => {
    for (const thing of list) {
      const at = placeOf(thing);
      if (at && isOnTile(site.tile, at)) draw(site, thing);
    }
  };
  drawHere(things.boards, ({ at }) => at, drawBoard);
  drawHere(things.walls, ({ from }) => from, drawWall);
  drawHere(things.decks, ({ at }) => at, drawDeck);
  drawHere(things.floats, ([start]) => start, drawFloats);
  drawHere(things.slides, ({ at }) => at, drawSlide);
  drawHere(things.playgrounds, ({ at }) => at, drawPlayground);
}

/** Paved walk along the shore and the sand of the playground. No grass grows on them */
export function paintPondGround(
  context: Context,
  tile: SouthTile,
  { promenades, playgrounds }: PondThings,
): void {
  const isNear = ([x, z]: Spot): boolean => Math.hypot(x - tile.cx, z - tile.cz) < 240;
  context.save();
  context.lineCap = context.lineJoin = 'round';
  context.strokeStyle = PAVING;
  for (const { line, width } of promenades) {
    if (!line.some(isNear)) continue;
    context.lineWidth = width;
    context.beginPath();
    for (const [x, z] of line) context.lineTo(x - tile.cx, z - tile.cz);
    context.stroke();
  }
  context.fillStyle = SAND;
  for (const { at, turn } of playgrounds) {
    if (!isNear(at)) continue;
    context.translate(at[0] - tile.cx, at[1] - tile.cz);
    context.rotate(-turn);
    context.fillRect(-9.5, -3.2, 19, 6.4);
  }
  context.restore();
}
