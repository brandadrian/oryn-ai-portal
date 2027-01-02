import type { CultureMuseumContent } from '../../../../content/schemas/landmarks';
import type { Facade } from '../facade';
import type { Site } from '../site';
import { drawClassicWindow } from '../windows';
import { ORDER_OUT_M, SHAFT, type MuseumColors } from './museum-look';

const WINDOW = { width: 1.3, lower: 2.6, upper: 2.3 } as const;
const PEDIMENT_TILT = 0.5;
const GUTTER_OUT_M = 1.2;
/** The east side is lower than the entrance front */
const SIDE_BEAM_M = 0.9;
const SIDE_LOWER_M = 0.9;
const SIDES = [-1, 1] as const;

/** Window with a stone surround, a sill on small brackets and a pediment or a flat cornice */
export function drawStoneWindow(
  facade: Facade,
  [middle, y]: readonly [number, number],
  height: number,
  { stone }: MuseumColors,
  hasPediment: boolean,
): void {
  const { width } = WINDOW;
  const top = y + height / 2;
  drawClassicWindow(facade, [middle, y], [width, height], { color: stone });
  for (const side of SIDES) {
    facade.put('part', [middle + side * (width / 2 + 0.16), y, 0.16], [0.3, height + 0.3, 0.16], stone);
    facade.put(
      'part',
      [middle + side * (width / 2 + 0.1), y - height / 2 - 0.4, 0.2],
      [0.22, 0.4, 0.2],
      stone,
    );
  }
  facade.put('part', [middle, y - height / 2 - 0.12, 0.28], [width + 0.8, 0.18, 0.28], stone);
  facade.put('part', [middle, top + 0.32, 0.2], [width + 0.6, 0.42, 0.2], stone);
  facade.put('part', [middle, top + 0.6, 0.36], [width + 1, 0.16, 0.36], stone);
  if (!hasPediment) return;
  for (const side of SIDES)
    facade.put(
      'part',
      [middle + side * (width / 4 + 0.24), top + 0.88, 0.34],
      [width / 2 + 0.72, 0.14, 0.34],
      stone,
      -side * PEDIMENT_TILT,
    );
  facade.put('part', [middle, top + 0.8, 0.14], [width * 0.6, 0.3, 0.14], stone);
}

/** Ionic column: round base, tapered shaft and a capital with two scrolls */
function drawColumn(facade: Facade, along: number, museum: CultureMuseumContent, stone: number): void {
  const { widthM } = museum.columns;
  const { floor, beam } = museum.heights;
  const axis = ORDER_OUT_M - widthM / 2;
  const front = ORDER_OUT_M + 0.12;
  facade.put('part', [along, floor + 0.12, front], [widthM + 0.34, 0.24, widthM + 0.34], stone);
  facade.put(SHAFT, [along, floor + 0.36, axis], [widthM * 1.18, 0.26, widthM * 1.18], stone);
  facade.put(SHAFT, [along, (floor + beam) / 2, axis], [widthM, beam - floor - 0.7, widthM], stone);
  facade.put('part', [along, beam - 0.12, front], [widthM + 0.3, 0.24, widthM + 0.24], stone);
  for (const side of SIDES)
    facade.put(
      'part',
      [along + side * (widthM / 2 + 0.06), beam - 0.45, front],
      [0.42, 0.46, widthM + 0.2],
      stone,
    );
  facade.put('part', [along, beam - 0.38, front - 0.06], [widthM, 0.28, widthM + 0.08], stone);
}

/** Dark door of bronze in the middle with a tablet above it */
function drawMainDoor(facade: Facade, floor: number, { stone, door }: MuseumColors): void {
  facade.put('part', [0, floor + 1.25, 0.14], [1.5, 2.5, 0.1], door);
  for (const side of SIDES) {
    facade.put('part', [side * 0.95, floor + 1.35, 0.24], [0.34, 2.7, 0.24], stone);
    for (const up of [0.6, 1.3, 2])
      facade.put('part', [side * 0.36, floor + up, 0.18], [0.5, 0.5, 0.05], 0x45403b);
  }
  facade.put('part', [0, floor + 2.85, 0.32], [2.5, 0.3, 0.32], stone);
  facade.put('part', [0, floor + 3.75, 0.14], [1.9, 1.1, 0.1], stone);
}

/** Wall behind the columns: the door, two glass doors at the ends, windows in between and above */
function drawBays(facade: Facade, museum: CultureMuseumContent, colors: MuseumColors): void {
  const { columns, heights } = museum;
  const bays = columns.count - 1;
  const last = (bays - 1) / 2;
  for (let bay = -last; bay <= last; bay++) {
    const middle = bay * columns.stepM;
    drawStoneWindow(facade, [middle, heights.upperWindow], WINDOW.upper, colors, true);
    if (!bay) drawMainDoor(facade, heights.floor, colors);
    else if (Math.abs(bay) === last)
      drawStoneWindow(facade, [middle, heights.floor + 1.95], 3.5, colors, false);
    else drawStoneWindow(facade, [middle, heights.lowerWindow], WINDOW.lower, colors, false);
  }
}

/** White field with two windows between pillars of sandstone, as far out as the columns */
function drawWing(facade: Facade, side: number, museum: CultureMuseumContent, colors: MuseumColors): void {
  const { wings, heights } = museum;
  const { base, length } = facade;
  const inner = (museum.columns.count - 1) * (museum.columns.stepM / 2) + museum.columns.widthM / 2 + 0.1;
  const block = (
    [from, to]: readonly [number, number],
    [low, high]: readonly [number, number],
    out: number,
    color: number,
  ) => {
    facade.put(
      'part',
      [(side * (from + to)) / 2, (low + high) / 2, out],
      [to - from, high - low, out],
      color,
    );
  };
  block([inner, length / 2], [base, heights.beam], ORDER_OUT_M - 0.06, colors.stone);
  block([inner, length / 2], [base, heights.floor], ORDER_OUT_M + 0.04, colors.base);
  block([wings.fromM, wings.toM], [heights.floor + 0.3, heights.beam - 0.1], ORDER_OUT_M, colors.plaster);
  const front = facade.shifted(ORDER_OUT_M);
  drawStoneWindow(front, [side * wings.windowM, heights.lowerWindow], WINDOW.lower, colors, false);
  drawStoneWindow(front, [side * wings.windowM, heights.upperWindow], WINDOW.upper, colors, true);
}

/** Beam over the columns, and the wide eaves with their green gutter */
function drawEaves(facade: Facade, { heights }: CultureMuseumContent, { stone, gutter }: MuseumColors): void {
  const { length, eave } = facade;
  const width = length + 0.3;
  const out = ORDER_OUT_M + 0.1;
  facade.put('part', [0, (heights.beam + eave) / 2, out], [width, eave - heights.beam, out], stone);
  facade.put('part', [0, heights.beam + 0.45, out + 0.1], [width + 0.1, 0.12, 0.2], stone);
  const edge = ORDER_OUT_M + GUTTER_OUT_M;
  facade.put('part', [0, eave - 0.1, edge], [length + 2 * GUTTER_OUT_M, 0.2, edge], gutter);
  facade.put('part', [0, eave + 0.08, edge + 0.12], [length + 2 * GUTTER_OUT_M + 0.2, 0.2, 0.24], gutter);
}

/** Entrance front of 1921 after photos: six Ionic columns between two white fields */
export function drawMuseumFront(
  facade: Facade,
  site: Site,
  museum: CultureMuseumContent,
  colors: MuseumColors,
): void {
  const { count, stepM } = museum.columns;
  facade.skin([museum.heights.floor, facade.eave], { material: site.materials.plaster, color: colors.stone });
  for (let i = 0; i < count; i++) drawColumn(facade, (i - (count - 1) / 2) * stepM, museum, colors.stone);
  drawBays(facade, museum, colors);
  for (const side of SIDES) drawWing(facade, side, museum, colors);
  drawEaves(facade, museum, colors);
}

/** East side: the same columns on a tall base of stone, with windows between them and plain fields beside */
export function drawColumnedSide(
  facade: Facade,
  site: Site,
  museum: CultureMuseumContent,
  colors: MuseumColors,
): void {
  const { base, eave, length } = facade;
  const { columns, axisM, heights } = museum;
  const beam = eave - SIDE_BEAM_M;
  const side: CultureMuseumContent = { ...museum, heights: { ...heights, beam } };
  const half = ((columns.count - 1) * columns.stepM) / 2;
  const { rustication, plaster } = site.materials;
  const stone = { material: rustication, color: colors.base, out: 0.12, across: 2.6, up: 1.3 };
  facade.skin([base, heights.floor], stone);
  facade.skin([heights.floor, eave], { material: plaster, color: colors.plaster });
  const width = half * 2 + columns.widthM * 2;
  facade.put(
    'part',
    [0, (base + heights.floor) / 2, ORDER_OUT_M + 0.2],
    [width, heights.floor - base, ORDER_OUT_M + 0.2],
    colors.base,
  );
  for (let i = 0; i < columns.count; i++) drawColumn(facade, i * columns.stepM - half, side, colors.stone);
  facade.put(
    'part',
    [0, beam + SIDE_BEAM_M / 2, ORDER_OUT_M + 0.1],
    [width, SIDE_BEAM_M, ORDER_OUT_M],
    colors.stone,
  );
  drawEaves(facade, side, colors);
  const windows = (middle: number): void => {
    drawStoneWindow(facade, [middle, heights.lowerWindow], WINDOW.lower, colors, false);
    drawStoneWindow(facade, [middle, heights.upperWindow - SIDE_LOWER_M], WINDOW.upper, colors, false);
  };
  for (let bay = 0.5; bay < columns.count - 1; bay++) windows(bay * columns.stepM - half);
  for (let out = half + axisM; out < length / 2 - 1; out += axisM) for (const at of SIDES) windows(at * out);
}
