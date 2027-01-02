// The Milchhüsli after the photo by EtschPat: mint boards, blue-grey frame, mossy roof with red barge boards,
// counter windows with shelves and raised shutters, ice cream sign on the ground
import type { KioskContent } from '../../../content/schemas/dreiweieren';
import type { HandPlace } from './hand-place';
import { placeAt, type SouthSite } from './site';

const LENGTH = 4.7;
const WIDTH = 3.5;
const SILL = 0.9;
const HEAD = 2.2;
const EAVE = 2.5;
const RIDGE = 4.5;
const OVERHANG = 0.45;
const FRAME = 0x7fa6b5;
const BARGE = 0xb2413c;
const DARK = 0x2a2622;
const SHELF = 0x8a6d49;
const SHUTTER = 0xe9ece8;
const GOODS = [0xd7392f, 0xe8b52c, 0x2b62a8, 0x4f8a5c, 0xe8737f, 0xf2f2ee];

/** Counter, dark room behind it, shelves with goods and the raised shutter. The face lies at w = deep. */
function drawWindow(place: HandPlace, y: number, [from, to]: readonly [number, number], deep: number): void {
  const [middle, width] = [(from + to) / 2, to - from];
  const inward = deep > 0 ? -1 : 1;
  place.box([middle, y + SILL, deep - inward * 0.12], [width + 0.12, 0.08, 0.34], FRAME);
  for (const level of [1.45, 1.85]) {
    place.box([middle, y + level, deep + inward * 0.35], [width - 0.1, 0.04, 0.25], SHELF);
    for (let along = from + 0.15, i = 0; along < to - 0.1; along += 0.19, i++)
      place.box([along, y + level + 0.14, deep + inward * 0.35], [0.14, 0.24, 0.14], GOODS[i % 6] ?? 0);
  }
  place.box([middle, y + HEAD + 0.12, deep - inward * 0.42], [width + 0.1, 0.05, 0.75], SHUTTER);
  for (const along of [from + 0.1, to - 0.1])
    place.beam(
      [along, y + HEAD - 0.5, deep - inward * 0.04],
      [along, y + HEAD + 0.1, deep - inward * 0.6],
      [0.04, 0.04],
      DARK,
    );
}

interface Face {
  /** Half the length of the wall */
  half: number;
  /** Place of the wall on w */
  deep: number;
  windows: readonly (readonly [number, number])[];
}

/** One long or short wall with the openings of its windows */
function drawFace(site: SouthSite, place: HandPlace, y: number, { half, deep, windows }: Face): void {
  const { mint } = site.materials;
  place.wall(mint, [-half, half], [y, y + SILL], deep);
  place.wall(mint, [-half, half], [y + HEAD, y + EAVE], deep);
  let start = -half;
  for (const [from, to] of windows) {
    place.wall(mint, [start, from], [y + SILL, y + HEAD], deep);
    start = to;
  }
  place.wall(mint, [start, half], [y + SILL, y + HEAD], deep);
  for (const along of [-half + 0.07, half - 0.07, ...windows.flat()])
    place.box([along, y + EAVE / 2, deep], [0.13, EAVE, 0.12], FRAME);
  for (const level of [0.12, SILL, HEAD, EAVE - 0.06])
    if (level === SILL || level === HEAD)
      for (const [from, to] of windows)
        place.box([(from + to) / 2, y + level, deep], [to - from, 0.1, 0.12], FRAME);
    else place.box([0, y + level, deep], [half * 2, 0.12, 0.12], FRAME);
}

function drawRoof(site: SouthSite, place: HandPlace, y: number): void {
  const [half, side] = [LENGTH / 2 + OVERHANG, WIDTH / 2 + OVERHANG];
  const foot = y + EAVE - 0.2;
  for (const sign of [-1, 1]) {
    place.quad(
      site.materials.tileMoss,
      [
        [-half * sign, foot, side * sign],
        [half * sign, foot, side * sign],
        [half * sign, y + RIDGE, 0],
        [-half * sign, y + RIDGE, 0],
      ],
      3,
      1.4,
    );
    for (const end of [-1, 1])
      place.beam([end * half, foot, sign * side], [end * half, y + RIDGE, 0], [0.16, 0.08], BARGE);
    place.beam([-half, foot, sign * side], [half, foot, sign * side], [0.08, 0.1], FRAME);
  }
  place.box([0, y + RIDGE + 0.02, 0], [half * 2, 0.08, 0.14], 0x5c4a3d);
}

/** Gable triangle with its frame. The side walls of the house run along u, so the gables look along u. */
function drawGable(site: SouthSite, place: HandPlace, y: number, end: 1 | -1): void {
  const [along, half] = [(end * LENGTH) / 2, WIDTH / 2];
  const top = y + RIDGE - 0.22;
  place.triangle(
    site.materials.mint,
    [
      [along, y + EAVE, half * end],
      [along, y + EAVE, -half * end],
      [along, top, 0],
    ],
    [0, 0, 1.7, 0, 0.85, 1],
  );
  place.box([along + end * 0.02, (y + EAVE + top) / 2, 0], [0.1, top - y - EAVE, 0.12], FRAME);
  for (const side of [-1, 1]) place.beam([along, y + EAVE, side * half], [along, top, 0], [0.12, 0.1], FRAME);
}

function drawSigns(site: SouthSite, place: HandPlace, y: number, { name, sign }: KioskContent): void {
  const front = WIDTH / 2;
  place.wall(
    site.labels.get(name, '#f4f1e6', '#3f7a34'),
    [-0.9, 0.9],
    [y + 2.24, y + 2.48],
    front + 0.08,
    99,
  );
  // Board on the path with the ice cream
  const board = site.labels.get(sign, '#2b62a8', '#ffffff', { w: 256, h: 384, size: 0.28 });
  place.wall(board, [1.5, 2.1], [y + 0.15, y + 1.15], front + 1.2, 99);
  for (const leg of [1.52, 2.08]) place.box([leg, y + 0.6, front + 1.17], [0.05, 1.2, 0.05], 0xb9bdbd);
  for (const [i, color] of [0xf3e2a8, 0xe8737f, 0x6b4330].entries())
    place.part('ring', [1.6 + i * 0.2, y + 0.4, front + 1.22], [0.18, 0.18, 0.18], color);
}

/** Milchhüsli: counter windows to the front (+w) and on one gable end */
export function drawMilkHouse(site: SouthSite, kiosk: KioskContent): void {
  const [x, z] = kiosk.at;
  const place = placeAt(site, x, z, kiosk.turn);
  const y = site.tools.groundAt(x, z) + 0.1;
  const [half, side] = [LENGTH / 2, WIDTH / 2];
  const windows = [
    [-1.9, -0.2],
    [0.2, 1.9],
  ] as const;
  drawFace(site, place, y, { half, deep: side, windows });
  drawFace(site, place, y, { half, deep: -side, windows: [] });
  for (const window of windows) drawWindow(place, y, window, side);
  // Gable ends are walls across u: drawn with a place turned by a quarter
  for (const end of [-1, 1] as const) {
    const [ex, , ez] = place.at((end * LENGTH) / 2, 0, 0);
    const across = placeAt(site, ex, ez, kiosk.turn + (end * Math.PI) / 2);
    const openings = end < 0 ? ([[0.1, 1.4]] as const) : [];
    drawFace(site, across, y, { half: side, deep: 0, windows: openings });
    for (const opening of openings) drawWindow(across, y, opening, 0);
    drawGable(site, place, y, end);
  }
  place.box([0, y - 0.05, 0], [LENGTH + 0.16, 0.3, WIDTH + 0.16], 0x9b978c);
  place.box([0, y + 1.1, -side + 0.1], [LENGTH - 0.3, 1.9, 0.06], DARK);
  drawRoof(site, place, y);
  drawSigns(site, place, y, kiosk);
  place.solid(site.tile, [-half, half], [-side, side]);
}
