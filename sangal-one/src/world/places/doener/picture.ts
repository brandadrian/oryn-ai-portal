// The one picture of the room: wood, tiles, board, writing, salad, cans and meat side by side
import type { CanvasTexture } from 'three';
import type { DoenerContent } from '../../../content/schemas/doener';
import type { Random } from '../../../shared/random';
import { paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';

const SIZE_PX = 1024;
const EDGE_PX = 3;
type Box = readonly [x: number, y: number, width: number, height: number];
const PLACES = {
  plain: [24, 24, 16, 16],
  neon: [0, 64, 512, 128],
  wood: [0, 512, 512, 512],
  menu: [512, 0, 512, 192],
  poster: [0, 224, 192, 272],
  salad: [512, 256, 512, 128],
  tiles: [512, 512, 256, 256],
  meat: [512, 768, 256, 256],
  cans: [768, 512, 256, 512],
} as const satisfies Record<string, Box>;

export type PictureName = keyof typeof PLACES;

/** Place in the picture for a share between 0 and 1, counted from the bottom left */
export function placeIn(name: PictureName, across: number, up: number): [u: number, v: number] {
  const [x, y, width, height] = PLACES[name];
  // A little inside, so that the neighbour does not shine through from afar
  const inside = (share: number, length: number): number => EDGE_PX + share * (length - 2 * EDGE_PX);
  return [(x + inside(across, width)) / SIZE_PX, 1 - (y + inside(1 - up, height)) / SIZE_PX];
}

interface Painter {
  context: Context;
  fill: Fill;
  random: Random;
}

const gray = (tone: number): string => `rgb(${tone},${tone},${tone})`;

function paintWood({ fill, random }: Painter, [x, y, width, height]: Box): void {
  const planks = 6;
  const plank = width / planks;
  for (let i = 0; i < planks; i++) {
    const tone = 0.82 + random() * 0.3;
    const color = [150, 104, 64].map((part) => Math.round(part * tone)).join(',');
    fill(x + i * plank, y, plank, height, `rgb(${color})`);
    for (let j = 0; j < 46; j++) {
      const line = x + i * plank + random() * plank;
      fill(
        line,
        y + random() * height * 0.7,
        1,
        height * (0.1 + random() * 0.4),
        `rgba(60,34,14,${0.05 + random() * 0.13})`,
      );
    }
    fill(x + i * plank, y, 2, height, '#3a2414');
    fill(x + i * plank, y + random() * height, plank, 2, '#3a2414');
  }
}

/** Glazed tiles in a brick pattern, light here and coloured by the wall */
function paintTiles({ context, fill, random }: Painter, [x, y, width, height]: Box): void {
  fill(x, y, width, height, gray(90));
  const [columns, rows] = [2, 8];
  const [wide, high] = [width / columns, height / rows];
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  for (let row = 0; row < rows; row++)
    for (let column = -1; column < columns; column++) {
      const left = x + (column + (row % 2) / 2) * wide;
      const shine = context.createLinearGradient(0, y + row * high, 0, y + (row + 1) * high);
      const tone = 190 + random() * 40;
      shine.addColorStop(0, gray(Math.round(tone + 25)));
      shine.addColorStop(0.3, gray(Math.round(tone)));
      shine.addColorStop(1, gray(Math.round(tone - 35)));
      // The half tile on the right goes on at the left edge
      for (const shift of [0, width]) fill(left + 2 + shift, y + row * high + 2, wide - 4, high - 4, shine);
    }
  context.restore();
}

function paintMenu(
  { context, fill }: Painter,
  [x, y, width, height]: Box,
  { title, items }: DoenerContent['menu'],
): void {
  fill(x, y, width, height, '#17181a');
  const columns = 3;
  const wide = width / columns;
  context.textAlign = 'left';
  for (let i = 0; i < columns; i++)
    fill(x + i * wide + 3, y + 3, wide - 6, height - 6, i === 1 ? '#8e2f2a' : '#232527');
  context.textAlign = 'center';
  context.fillStyle = '#fff4dc';
  context.font = 'bold 46px Georgia';
  context.fillText(title, x + wide * 1.5, y + height * 0.42, wide - 20);
  context.fillStyle = '#f0c869';
  for (let i = 0; i < 3; i++) context.fillRect(x + wide * 1.5 - 33 + i * 26, y + height * 0.62, 14, 14);
  context.font = '600 25px Arial';
  const half = Math.ceil(items.length / 2);
  items.forEach((item, i) => {
    const column = i < half ? 0 : 2;
    const row = i % half;
    const line = y + ((row + 0.75) * (height - 16)) / half;
    context.fillStyle = '#f6efe0';
    context.fillText(item, x + wide * (column + 0.5), line, wide - 24);
    context.fillStyle = '#8e2f2a';
    context.fillRect(x + wide * (column + 0.5) - 30, line + 10, 60, 3);
  });
}

/** The same menu as a poster for the lane */
function paintPoster(
  { context, fill }: Painter,
  [x, y, width, height]: Box,
  { title, items }: DoenerContent['menu'],
): void {
  fill(x, y, width, height, '#f4ecd9');
  fill(x, y, width, 62, '#8e2f2a');
  context.textAlign = 'center';
  context.fillStyle = '#fff4dc';
  context.font = 'bold 40px Georgia';
  context.fillText(title, x + width / 2, y + 45, width - 20);
  context.fillStyle = '#2b2523';
  context.font = '600 21px Arial';
  items.forEach((item, i) => {
    context.fillText(item, x + width / 2, y + 92 + (i * (height - 100)) / items.length, width - 20);
  });
}

function paintNeon({ context, fill }: Painter, [x, y, width, height]: Box, text: string): void {
  fill(x, y, width, height, '#1a1917');
  context.textAlign = 'center';
  context.font = 'italic bold 62px Georgia';
  context.lineJoin = 'round';
  const middle = [x + width / 2, y + height * 0.64] as const;
  context.shadowColor = '#ff6a3c';
  for (const [blur, line, color] of [
    [26, 7, '#d8431c'],
    [10, 4, '#ff8a52'],
    [0, 1.6, '#ffe9d2'],
  ] as const) {
    context.shadowBlur = blur;
    context.lineWidth = line;
    context.strokeStyle = color;
    context.strokeText(text, ...middle, width - 60);
  }
  context.shadowBlur = 0;
}

/** Steel trays with lettuce, tomatoes, cucumber, red cabbage, onions and sauce */
function paintSalad({ context, fill, random }: Painter, [x, y, width, height]: Box): void {
  const trays = [
    ['#5d9a35', '#86bd4b', '#3f7a26'],
    ['#c3301f', '#dd4a31', '#a32417'],
    ['#7fae55', '#cfe0a0', '#56873a'],
    ['#6c2450', '#8d3a6c', '#521a3d'],
    ['#efe7df', '#d9c2d4', '#fbf8f2'],
    ['#f3efe2', '#e7e0cc', '#fffdf6'],
  ];
  const wide = width / trays.length;
  fill(x, y, width, height, '#b9bec1');
  trays.forEach((colors, tray) => {
    const [left, top, right, bottom] = [
      x + tray * wide + 6,
      y + 8,
      x + (tray + 1) * wide - 6,
      y + height - 8,
    ];
    fill(left, top, right - left, bottom - top, colors[0] ?? '#ffffff');
    for (let i = 0; i < 150; i++) {
      const size = 3 + random() * 6;
      context.fillStyle = colors[i % colors.length] ?? '#ffffff';
      context.beginPath();
      context.ellipse(
        left + size + random() * (right - left - 2 * size),
        top + size + random() * (bottom - top - 2 * size),
        size,
        size * (0.3 + random() * 0.6),
        random() * Math.PI,
        0,
        2 * Math.PI,
      );
      context.fill();
    }
  });
}

function paintCans({ fill, random }: Painter, [x, y, width, height]: Box, colors: readonly string[]): void {
  fill(x, y, width, height, '#dfe8ea');
  const [rows, columns] = [5, 7];
  for (let row = 0; row < rows; row++) {
    const foot = y + ((row + 1) * height) / rows;
    for (let i = 0; i < columns; i++) {
      const left = x + 8 + (i * (width - 16)) / columns;
      const color = colors[(row + Math.floor(i / 2)) % colors.length] ?? '#ffffff';
      const high = 66 + Math.floor(random() * 2) * 12;
      fill(left + 2, foot - 8 - high, 28, high, color);
      fill(left + 6, foot - 8 - high, 5, high, '#ffffff66');
      fill(left + 2, foot - 8 - high * 0.62, 28, high * 0.26, '#f7f3e8');
    }
    fill(x, foot - 8, width, 8, '#8d979b');
  }
}

/** Thin layers of roasted meat */
function paintMeat({ context, fill, random }: Painter, [x, y, width, height]: Box): void {
  fill(x, y, width, height, '#8a4f2a');
  const colors = ['#5e2f16', '#a5653a', '#c08350', '#6f3a1c', '#3d1e0f', '#b3713f'];
  for (let i = 0; i < 620; i++) {
    const wide = 14 + random() * 46;
    const left = x + random() * (width - wide);
    context.globalAlpha = 0.35 + random() * 0.5;
    fill(
      left,
      y + random() * (height - 6),
      wide,
      1.5 + random() * 4.5,
      colors[i % colors.length] ?? '#8a4f2a',
    );
  }
  context.globalAlpha = 1;
}

/** `scale` below 1 saves memory on a phone. */
export const paintRoomPicture = (content: DoenerContent, random: Random, scale: number): CanvasTexture =>
  paintTexture(SIZE_PX * scale, SIZE_PX * scale, (context, fill) => {
    context.scale(scale, scale);
    const painter = { context, fill, random };
    fill(0, 0, SIZE_PX, SIZE_PX, '#4a3323');
    fill(0, 0, 64, 64, '#ffffff');
    paintWood(painter, PLACES.wood);
    paintTiles(painter, PLACES.tiles);
    paintMenu(painter, PLACES.menu, content.menu);
    paintPoster(painter, PLACES.poster, content.menu);
    paintNeon(painter, PLACES.neon, content.neon);
    paintSalad(painter, PLACES.salad);
    paintCans(painter, PLACES.cans, content.drinks);
    paintMeat(painter, PLACES.meat);
  });
