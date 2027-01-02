import { TorusGeometry } from 'three';
import type { Position } from '../../../shared/geometry';
import { colorNumber } from '../../building-kit/wall-frame';
import { CONCRETE, DARK_STEEL, STEEL, addCube, drawStandingText, type DrawProp } from './prop-site';

let wheel: TorusGeometry | undefined;
const BLACK = colorNumber('#1d1e20');

export const bowlPlanter: DrawProp = (body) => {
  body.lathe(
    [
      [0.35, 0],
      [0.7, 0.14],
      [1.15, 0.42],
      [1.2, 0.5],
      [1.1, 0.5],
      [0.95, 0.42],
    ],
    18,
    CONCRETE,
  );
  body.add('ball', colorNumber('#5f7f3c'), [0, 0.42, 0], { size: [2, 0.3, 2] });
  return 1.15;
};

export const slatBench: DrawProp = (body) => {
  for (const side of [-1, 1]) {
    addCube(body, DARK_STEEL, [side * 0.85, 0.2, 0], [0.06, 0.42, 0.06, 0, 0, side * 0.35]);
    addCube(body, DARK_STEEL, [side * 0.75, 0.38, 0], [0.06, 0.05, 0.55]);
  }
  for (let slat = 0; slat < 5; slat++)
    addCube(body, colorNumber('#2f3235'), [0, 0.43, -0.24 + slat * 0.12], [2.2, 0.05, 0.085]);
  return 0.5;
};

export const cafeTable: DrawProp = (body, { umbrella }) => {
  body.lathe(
    [
      [0.25, 0],
      [0.25, 0.04],
      [0.03, 0.06],
      [0.03, 0.72],
      [0.36, 0.72],
      [0.36, 0.76],
      [0, 0.76],
    ],
    12,
    colorNumber('#c9c6bd'),
  );
  const seat = colorNumber('#3b3e40');
  for (const side of [-1, 1]) {
    addCube(body, seat, [side * 0.7, 0.45, 0], [0.42, 0.04, 0.42]);
    addCube(body, seat, [side * 0.9, 0.68, 0], [0.04, 0.42, 0.42]);
    for (const depth of [-0.17, 0.17]) addCube(body, STEEL, [side * 0.7, 0.22, depth], [0.36, 0.44, 0.03]);
  }
  if (umbrella) {
    body.limb([0, 0, 0], [0, 2.5, 0], 0.03, STEEL);
    body.lathe(
      [
        [1.5, 2.15],
        [1.48, 2.2],
        [0.05, 2.7],
      ],
      8,
      colorNumber('#c93a2b'),
    );
  }
  return 0.45;
};

export const lightMast: DrawProp = (body) => {
  body.limb([0, 0, 0], [0, 15, 0], 0.17, DARK_STEEL, 0.1);
  for (const height of [12.5, 13.6, 14.7]) {
    for (const side of [-1, 1])
      addCube(body, DARK_STEEL, [side * 0.45, height, 0], [0.45, 0.28, 0.35, 0, 0, side * 0.3]);
    addCube(body, DARK_STEEL, [0, height, 0], [0.9, 0.07, 0.07]);
  }
  return 0.25;
};

export const bin: DrawProp = (body) => {
  body.lathe(
    [
      [0.22, 0],
      [0.24, 0.9],
      [0.2, 0.98],
      [0, 0.98],
    ],
    14,
    colorNumber('#b4b8b9'),
  );
  return 0.25;
};

export const bicycle: DrawProp = (body, { color }) => {
  wheel ??= new TorusGeometry(0.33, 0.022, 5, 16);
  for (const along of [-0.52, 0.52]) body.add(wheel, BLACK, [along, 0.35, 0]);
  const [rear, front, pedals, seat, head]: [Position, Position, Position, Position, Position] = [
    [-0.52, 0.35, 0],
    [0.52, 0.35, 0],
    [-0.05, 0.3, 0],
    [-0.2, 0.82, 0],
    [0.38, 0.85, 0],
  ];
  const tubes: [Position, Position][] = [
    [rear, pedals],
    [pedals, seat],
    [seat, rear],
    [seat, head],
    [pedals, head],
    [head, front],
  ];
  for (const [from, to] of tubes) body.limb(from, to, 0.016, colorNumber(color ?? '#000000'));
  addCube(body, BLACK, [-0.24, 0.92, 0], [0.26, 0.06, 0.14]);
  addCube(body, BLACK, [0.36, 1, 0], [0.05, 0.04, 0.5]);
  return 0.4;
};

export const letterBox =
  (labels: { letterBox: string }): DrawProp =>
  (body, prop, site) => {
    addCube(body, DARK_STEEL, [0, 0.35, 0], [0.1, 0.7, 0.1]);
    addCube(body, colorNumber('#f5c400'), [0, 1.1, 0], [0.5, 0.85, 0.36]);
    addCube(body, colorNumber('#3a3a3a'), [0, 1.38, 0.185], [0.34, 0.05, 0.01]);
    const area = site.sheet.addText({
      text: labels.letterBox,
      color: '#f5c400',
      textColor: '#1d1d1b',
      font: 'sans',
      width: 0.4,
      height: 0.12,
    });
    drawStandingText(site, prop, area, [1.15, 0.4, 0.12, 0.19]);
    return 0.3;
  };
