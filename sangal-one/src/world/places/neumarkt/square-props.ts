import type { BodyCollector } from '../../building-kit/body-collector';
import { colorNumber } from '../../building-kit/wall-frame';
import {
  CONCRETE,
  YELLOW,
  addCube,
  createPlate,
  drawStandingText,
  type DrawProp,
  type Prop,
  type PropSite,
} from './prop-site';

/** Texts of the things on the square */
export interface PropLabels {
  posterColumn: string;
  letterBox: string;
  parkingGarage: string;
  departures: string;
}

const POSTER_COLORS = ['#d9d3c4', '#b8433a', '#2f5f86', '#e0b84a', '#4b4e52', '#7fa39a'];

export const posterColumn =
  (labels: PropLabels): DrawProp =>
  (body, prop, site) => {
    body.lathe(
      [
        [0.66, 0],
        [0.66, 0.5],
        [0.58, 0.55],
        [0.58, 2.9],
        [0.7, 2.95],
        [0.7, 3.15],
        [0, 3.4],
      ],
      20,
      colorNumber('#8d8f8c'),
    );
    for (let poster = 0; poster < 12; poster++) {
      const angle = ((poster % 6) * Math.PI) / 3;
      const color = POSTER_COLORS[(poster * 5 + (poster > 5 ? 1 : 0)) % 6] ?? '#000000';
      addCube(
        body,
        colorNumber(color),
        [Math.sin(angle) * 0.56, poster > 5 ? 2.3 : 1.2, Math.cos(angle) * 0.56],
        [0.58, 1, 0.06, angle],
      );
    }
    const area = site.sheet.addText({
      text: labels.posterColumn,
      color: '#2b2d30',
      textColor: '#ffffff',
      font: 'sans',
      width: 0.9,
      height: 0.2,
    });
    drawStandingText(site, prop, area, [3.05, 0.9, 0.2, 0.71]);
    return 0.7;
  };

const POST_STEP_M = 1.4;

/** Dark glass box over the stairs to the car park; its outline in the survey already blocks the way */
export const parkingPavilion =
  (labels: PropLabels): DrawProp =>
  (body, prop, site) => {
    const [width, depth] = [prop.width ?? 0, prop.depth ?? 0];
    const post = colorNumber('#2c3437');
    addCube(body, colorNumber('#1f3d3f'), [0, 1, 0], [width, 3, depth]);
    addCube(body, colorNumber('#4b5356'), [0, 2.62, 0], [width + 0.9, 0.24, depth + 0.9]);
    for (const side of [-1, 1]) {
      for (let x = -width / 2; x <= width / 2; x += POST_STEP_M)
        addCube(body, post, [x, 1, (side * depth) / 2], [0.08, 3, 0.1]);
      for (let z = -depth / 2; z <= depth / 2; z += POST_STEP_M)
        addCube(body, post, [(side * width) / 2, 1, z], [0.1, 3, 0.08]);
    }
    const area = site.sheet.addText({
      text: labels.parkingGarage,
      color: '#1d5aa8',
      textColor: '#ffffff',
      font: 'sans',
      width: 3.4,
      height: 0.4,
    });
    drawStandingText(site, prop, area, [2.1, 3.4, 0.4, depth / 2 + 0.07]);
    return 0;
  };

export const stele: DrawProp = (body, prop, site) => {
  addCube(body, colorNumber('#22282b'), [0, 1.25, 0], [1.1, 2.5, 0.28]);
  const area = site.sheet.addText({
    text: prop.text ?? '',
    color: '#22282b',
    textColor: '#eef0ef',
    font: 'sans',
    width: 1,
    height: 0.9,
  });
  drawStandingText(site, prop, area, [1.9, 1, 0.9, 0.145]);
  return 0.5;
};

function drawStopBoards(site: PropSite, prop: Prop, departures: string): void {
  const board = site.sheet.addText({
    text: departures,
    color: '#15181a',
    textColor: '#f2b53c',
    font: 'sans',
    width: 1.2,
    height: 0.66,
  });
  const name = site.sheet.addText({
    text: prop.text ?? '',
    color: '#b51f2a',
    textColor: '#ffffff',
    font: 'sans',
    width: 1.2,
    height: 0.18,
  });
  const shifted = { ...prop, x: prop.x + 0.75 * Math.cos(prop.turn), z: prop.z - 0.75 * Math.sin(prop.turn) };
  drawStandingText(site, shifted, board, [
    2.75 + site.groundAt(prop.x, prop.z) - site.groundAt(shifted.x, shifted.z),
    1.2,
    0.66,
    0.085,
  ]);
  drawStandingText(site, shifted, name, [
    2.32 + site.groundAt(prop.x, prop.z) - site.groundAt(shifted.x, shifted.z),
    1.2,
    0.18,
    0.085,
  ]);
}

export const stopPost =
  (labels: PropLabels): DrawProp =>
  (body, prop, site) => {
    addCube(body, colorNumber('#7d8285'), [0, 1.6, 0], [0.2, 3.2, 0.14]);
    addCube(body, colorNumber('#15181a'), [0.75, 2.75, 0], [1.3, 0.75, 0.16]);
    addCube(body, colorNumber('#b51f2a'), [0.75, 2.32, 0], [1.3, 0.2, 0.16]);
    drawStopBoards(site, prop, labels.departures);
    return 0.2;
  };

const SHEET_TALL = createPlate([
  [-0.5, 0],
  [0.5, 0],
  [0.35, 1.5],
  [0.7, 2.7],
  [1.9, 3.4],
  [1.2, 4.1],
  [0.65, 5],
  [0.55, 7.4],
  [0.2, 6.2],
  [-0.1, 7.1],
  [-0.25, 5],
  [-0.35, 3],
]);
const SHEET_WING = createPlate([
  [-0.45, 0],
  [0.25, 0],
  [0.2, 1.6],
  [0.9, 2.4],
  [1.3, 3.1],
  [0.9, 4.9],
  [-0.1, 4.2],
  [-0.35, 3],
  [-1.5, 2.1],
  [-1.4, 1.7],
  [-0.3, 1.8],
]);
const SHEET_LOW = createPlate([
  [-1, 0],
  [0.9, 0],
  [0.7, 1],
  [1.1, 1.9],
  [0.2, 1.6],
  [-0.3, 2.3],
  [-0.7, 1.4],
]);
const FOUNTAIN_BASE: [number, number][] = [
  [-4.6, -1.8],
  [-1, -3.6],
  [3.4, -2.6],
  [4.8, 0.6],
  [2.2, 3.4],
  [-2.6, 3],
  [-4.9, 1],
];

function drawBasin(body: BodyCollector): void {
  body.add(createPlate(FOUNTAIN_BASE, 1.1).rotateX(Math.PI / 2), CONCRETE, [0, 0.55, 0]);
  body.lathe(
    [
      [1.05, 0.3],
      [1.05, 1.25],
      [1.15, 1.28],
      [1.15, 1.38],
      [0.98, 1.38],
      [0.98, 1.2],
      [0, 1.2],
    ],
    24,
    colorNumber('#7b2330'),
    [1.6, 0, 1],
  );
  body.lathe(
    [
      [0.97, 1.3],
      [0, 1.3],
    ],
    24,
    colorNumber('#c9b25a'),
    [1.6, 0, 1],
  );
}

/** Sculpture of riveted sheet metal on a concrete base */
export const fountain: DrawProp = (body) => {
  drawBasin(body);
  const sheet = (
    shape: typeof SHEET_TALL,
    color: string,
    at: [number, number, number],
    [width, height, turn]: [number, number, number],
  ) => body.add(shape, colorNumber(color), at, { size: [width, height, 1], turn });
  sheet(SHEET_TALL, '#d5d7d6', [1, 0.55, -1.3], [1, 1, 0.2]);
  sheet(SHEET_TALL, '#8f2f33', [0.75, 0.55, -1.25], [0.22, 0.97, 1.4]);
  sheet(SHEET_LOW, '#2e3338', [1.2, 0.55, -1.2], [1, 1.5, 0.75]);
  sheet(SHEET_WING, '#c9cccc', [-2.5, 0.55, 0.3], [1, 1, 0.35]);
  sheet(SHEET_WING, '#2e3338', [-2.5, 0.55, 0.2], [0.7, 0.6, 1.7]);
  sheet(SHEET_LOW, '#6f7779', [-0.7, 0.55, -1.4], [1, 1, -0.4]);
  sheet(SHEET_LOW, '#b8332e', [-0.9, 0.55, -1.9], [0.7, 0.8, 0.9]);
  body.limb([0.3, 0.55, -0.9], [0.3, 4.4, -0.9], 0.06, YELLOW);
  addCube(body, colorNumber('#b8332e'), [1, 3.5, -1.3], [2, 0.08, 0.5, 0.2]);
  addCube(body, YELLOW, [-2.5, 3.1, 0.35], [0.8, 0.07, 0.35, 0.35]);
  body.lathe(
    [
      [0.4, 0.5],
      [0.4, 1],
      [0, 1],
    ],
    14,
    colorNumber('#c8502c'),
    [-3.4, 0, -0.9],
  );
  return 4.4;
};
