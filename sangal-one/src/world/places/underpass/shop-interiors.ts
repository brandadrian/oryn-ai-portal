// What can be seen behind the window of a shop. Measures in points of a picture with 1024 × 512
import type { ShopFrontContent } from '../../../content/schemas/underpasses';
import { pickFrom, type Random } from '../../../shared/random';
import type { Context, Fill } from '../../rendering/canvas-texture';

interface Painter {
  context: Context;
  fill: Fill;
  random: Random;
}

interface Interior {
  goods: readonly [string, ...string[]];
  shelf: { rows: number; rowHeight: number; width: number };
  item: {
    width: number;
    height: number;
    heightSpread: number;
    shape: 'round' | 'bottle' | 'magazine' | 'box';
  };
  menuBoards?: { left: number; distance: number; width: number };
  counter?: { color: string; personX: number; hasDisplay: boolean };
}

const INTERIORS: Record<ShopFrontContent['interior'], Interior> = {
  bakery: {
    goods: ['#b8743a', '#d79a4e', '#8f5527', '#e6bb72'],
    shelf: { rows: 2, rowHeight: 66, width: 560 },
    item: { width: 26, height: 16, heightSpread: 12, shape: 'round' },
    menuBoards: { left: 630, distance: 118, width: 106 },
    counter: { color: '#5a3d29', personX: 505, hasDisplay: true },
  },
  cafe: {
    goods: ['#e9e2d2', '#7a5236', '#31584a', '#c7a778'],
    shelf: { rows: 2, rowHeight: 66, width: 330 },
    item: { width: 26, height: 16, heightSpread: 12, shape: 'box' },
    menuBoards: { left: 400, distance: 180, width: 164 },
    counter: { color: '#5a3d29', personX: 505, hasDisplay: true },
  },
  kiosk: {
    goods: ['#c8452f', '#2f6fa8', '#e8c341', '#e9e6df', '#3f8f5a', '#7a3f7f'],
    shelf: { rows: 4, rowHeight: 74, width: 940 },
    item: { width: 34, height: 46, heightSpread: 0, shape: 'magazine' },
    counter: { color: '#31486b', personX: 330, hasDisplay: false },
  },
  shelves: {
    goods: ['#3f6f3a', '#8a2f2a', '#c9952f', '#27405f', '#d9d3bf', '#5f3a24'],
    shelf: { rows: 4, rowHeight: 74, width: 940 },
    item: { width: 13, height: 38, heightSpread: 10, shape: 'bottle' },
  },
};

const COUNTER_Y = 372;
const WHITE = '#ffffff';

export function paintInterior(painter: Painter, { interior, textColor }: ShopFrontContent): void {
  const { goods, shelf, item, menuBoards, counter } = INTERIORS[interior];
  for (let row = 0; row < shelf.rows; row++) {
    const y = 168 + row * shelf.rowHeight;
    painter.fill(40, y - 58, shelf.width, 58, '#6b4c33');
    for (let x = 46; x < 32 + shelf.width; x += item.width) paintItem(painter, item, goods, [x, y]);
    painter.fill(36, y, shelf.width + 8, 7, '#e8c892');
  }
  if (menuBoards) paintMenuBoards(painter.fill, menuBoards, textColor === WHITE ? '#d9b46a' : textColor);
  if (counter) paintCounter(painter, counter, goods);
}

function paintItem(
  { context, fill, random }: Painter,
  { width, height, heightSpread, shape }: Interior['item'],
  goods: Interior['goods'],
  [x, y]: readonly [number, number],
): void {
  const itemHeight = heightSpread ? height + random() * heightSpread : height;
  const color = pickFrom(goods, random);
  if (shape === 'round') {
    paintOval(context, color, [x + width / 2, y - itemHeight / 2], [width / 2 - 1, itemHeight / 2]);
    return;
  }
  fill(x, y - itemHeight, width - 3, itemHeight, color);
  if (shape === 'bottle') fill(x + 3, y - itemHeight - 9, width - 9, 10, color);
  if (shape === 'magazine') fill(x + 3, y - itemHeight + 4, width - 9, 9, '#ffffffb0');
}

function paintOval(
  context: Context,
  color: string,
  [x, y]: readonly [number, number],
  [radiusX, radiusY]: readonly [number, number],
): void {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, 7);
  context.fill();
}

function paintMenuBoards(
  fill: Fill,
  { left, distance, width }: NonNullable<Interior['menuBoards']>,
  titleColor: string,
): void {
  for (let board = 0; board < 3; board++) {
    const x = left + board * distance;
    fill(x, 112, width, 92, '#1f2422');
    fill(x + 10, 122, width - 20, 10, titleColor);
    for (let line = 0; line < 5; line++) {
      fill(x + 10, 142 + line * 11, width * 0.5, 4, '#cfcabc');
      fill(x + width - 34, 142 + line * 11, 22, 4, '#cfcabc');
    }
  }
}

function paintCounter(
  painter: Painter,
  { color, personX, hasDisplay }: NonNullable<Interior['counter']>,
  goods: Interior['goods'],
): void {
  const { context, fill } = painter;
  fill(24, COUNTER_Y, 720, 112, color);
  fill(24, COUNTER_Y - 9, 720, 12, '#eadfc9');
  if (hasDisplay) paintGlassDisplay(painter, goods);

  fill(personX - 24, COUNTER_Y - 78, 48, 70, '#3a3f46');
  context.fillStyle = '#d9a884';
  context.beginPath();
  context.arc(personX, COUNTER_Y - 98, 19, 0, 7);
  context.fill();
  context.fillStyle = '#4a3324';
  context.beginPath();
  context.arc(personX, COUNTER_Y - 104, 19, 3.14, 6.29);
  context.fill();
}

function paintGlassDisplay({ context, fill, random }: Painter, goods: Interior['goods']): void {
  fill(60, COUNTER_Y - 64, 420, 56, '#dfeef066');
  fill(60, COUNTER_Y - 66, 420, 5, '#9aa3a5');
  for (let x = 80; x < 480; x += 28) {
    const color = pickFrom(goods, random);
    paintOval(context, color, [x, COUNTER_Y - 18], [12, 8]);
    paintOval(context, color, [x, COUNTER_Y - 42], [11, 7]);
  }
  // Coffee machine
  fill(540, COUNTER_Y - 74, 86, 66, '#9ba2a4');
  fill(550, COUNTER_Y - 60, 66, 16, '#2a2f31');
}
