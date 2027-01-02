import type { Context } from '../../../rendering/canvas-texture';
import { PhotoFront } from './photo-front';
import { ARIAL, drawOnFace, type PhotoKit } from './photo-kit';
import { drawDormers, drawWindows } from './photo-windows';

const STONE = 0xb5b3a8;
const SHUTTER = 0x93a5a2;
const WINDOWS = [272, 379, 485, 592, 698, 801, 904, 1007, 1112, 1217];
const POSTER_COLORS = [
  ['#12203c', '#e0a23a', '#f4efe2'],
  ['#6b1f2b', '#e9c9a0', '#ffffff'],
  ['#1f5a55', '#f0d060', '#ffffff'],
  ['#33304f', '#d86b5a', '#f4efe2'],
] as const;

function paintPoster(context: Context, [width, height]: [number, number], i: number): void {
  const [ground, disc, strip] = POSTER_COLORS[i % 4] ?? POSTER_COLORS[0];
  context.fillStyle = ground;
  context.fillRect(0, 0, width, height);
  context.fillStyle = disc;
  context.beginPath();
  context.arc(width * 0.5, height * (0.35 + i * 0.04), 15, 0, 7);
  context.fill();
  context.fillRect(8 + i * 3, height * 0.5, width - 16 - i * 5, 5);
  context.fillStyle = strip;
  context.fillRect(6, height - 16, width - 12, 5);
  context.fillRect(12, height - 8, width - 24, 3);
}

function drawUpperFloors(front: PhotoFront): void {
  drawWindows(front, [WINDOWS, 37], [292, 338], STONE, { shutters: SHUTTER });
  drawWindows(front, [WINDOWS, 37], [384, 440], STONE, { shutters: SHUTTER, hood: 1 });
  drawWindows(front, [WINDOWS, 37], [488, 546], STONE, { shutters: SHUTTER, hood: 1 });
  drawWindows(front, [[272, 379, 1217], 42], [607, 678], 0x55585a, { sash: 0x3c4043 });
  front.band([337, 343], 0.1, STONE);
  front.band([686, 692], 0.16, STONE);
  front.band([253, 268], 0.8, 0x77787a);
  for (let i = 0; i < 46; i++)
    front.part(
      [(i / 45 - 0.5) * front.length * 0.99, front.up(272), 0.25],
      [0.2, 0.25, 0.5],
      STONE,
      0,
      'trim',
    );
  front.box([185, 415], [692, 825], 0.06, 0x9c9d99);
  front.box([1168, 1280], [692, 825], 0.06, 0x9c9d99);
  for (const [letter, column] of [
    ['H', 640],
    ['E', 694],
    ['C', 748],
    ['H', 802],
    ['T', 856],
  ] as const)
    front.sign({ text: letter, color: '#8d9a9a' }, [column, 462], 1.5, 0.12);
  for (let i = 0; i < 4; i++)
    front.box([415 + i * 190, 605 + i * 190], [i === 1 || i === 2 ? 185 : 215, 250], -0.9, 0x4b4f52, -3);
  drawDormers(front, [[380, 484, 1003, 1106], 26], [192, 236], 0x565b5d);
}

/** Steakhouse on the right, posters and the sign of the cinema on the left */
function drawPosters(front: PhotoFront): void {
  const { kit } = front;
  front.shop([1200, 1240], [722, 822], 3);
  front.sign(
    { text: 'AL CAPONE', color: '#f2ead8', font: ARIAL, board: '#8c1f24', longest: 4.6 },
    [1215, 705],
    0.75,
    0.14,
  );
  for (const [column, i] of [
    [259, 0],
    [289, 1],
    [365, 2],
    [395, 3],
  ] as const) {
    front.box([column - 15, column + 15], [742, 812], 0.12, 0x24282c);
    const { area } = kit.sheet.add('plakat' + String(i), 52, (context, width, height) => {
      paintPoster(context, [width, height], i);
    });
    drawOnFace(kit, front.face, area, [front.across(column), front.up(777), 0.13], [0.74, 1.75]);
  }
  for (const column of [274, 380])
    front.sign(
      { text: 'blue Cinema', color: '#ffffff', font: ARIAL, board: '#1238d8', longest: 2.2 },
      [column, 728],
      0.5,
      0.15,
    );
}

/** Bohl 1: house front of the Hecht with the cinema Scala */
export function drawBohl1Front(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [-54.69, -225.19, -24.72, -226.67],
    base: -3.05,
    eave: 13.6,
    photo: [185, 1280, 825, 255],
    step: [-8.8, 9.5, 0.6],
  });
  drawUpperFloors(front);
  drawPosters(front);
}
