import { MeshStandardMaterial, type Texture } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { Context } from '../../../rendering/canvas-texture';
import { paintTexture } from '../../../rendering/canvas-texture';
import { frameOn } from '../old-town-site';
import { findWall, findWallOrFail, type WestSite } from './west-site';

/** Lettering on house walls, all on one sheet: text and colour */
const WORDS = [
  ['Wirtschaft zur Alten Post', '#2b2b2b'],
  ['Zur Wahrheit', '#5a3a34'],
  ['Zum Strauss', '#3b3b38'],
  ['GASTHOF SCHWANEN', '#4b2a30'],
  ['RESTAURANT KLOSTERHOF', '#5a2e36'],
  ['Buchhandlung zur Rose', '#85857f'],
  ['AM GALLUSPLATZ', '#f0d9c9'],
  ['GLORIA STAR', '#8b8d80'],
] as const;

/** Where each lettering stands: house, a place near its wall, middle along the wall, height and width */
const PLACES = [
  ['396666848', -28, 38.5, 0, 3.05, 7],
  ['242791355', -102, 232.8, -1, 7.2, 6],
  ['2426963062', -115.5, 217, 0.6, 6.6, 6],
  ['242696322', -112, 204.2, 0, 3.6, 9],
  ['2426963162', -102.9, 149.5, 0, 7, 7],
  ['131849436', -87.4, 107.7, 3, 3.9, 9],
  ['242696312', -91.8, 176, 0, 3.8, 8],
  ['242696294', -85.6, 195, 0, 3.6, 6],
] as const;

/** Painting without a background, the wall shows through */
function createClearPicture(map: Texture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ map, roughness: 0.9, transparent: true, alphaTest: 0.25 });
  material.userData.placed = true;
  return material;
}

export function drawWallLettering(site: WestSite): void {
  const ink = createClearPicture(
    paintTexture(1024, 512, (context) => {
      context.clearRect(0, 0, 1024, 512);
      context.textAlign = 'center';
      WORDS.forEach(([text, color], index) => {
        context.fillStyle = color;
        context.font = (text === text.toUpperCase() ? 'bold 44px ' : 'italic bold 50px ') + 'Georgia';
        context.fillText(text, 512, index * 64 + 48, 1000);
      });
    }),
  );
  PLACES.forEach(([id, x, z, along, y, width], index) => {
    const found = findWall(site, id, x, z);
    if (!found) return;
    const frame = frameOn(site.batch, found[0]);
    const height = width / 16;
    const upper = 1 - index / 8;
    const lower = upper - 1 / 8;
    const corner = (right: number, up: number): Position =>
      frame.at(along + right * (width / 2), y + up * (height / 2), 0.1);
    const [bottomLeft, bottomRight, topRight, topLeft] = [
      corner(-1, -1),
      corner(1, -1),
      corner(1, 1),
      corner(-1, 1),
    ];
    site.batch.triangle(ink, [bottomLeft, bottomRight, topRight], [0, lower, 1, lower, 1, upper]);
    site.batch.triangle(ink, [bottomLeft, topRight, topLeft], [0, lower, 1, upper, 0, upper]);
  });
}

type Blob = (x: number, y: number, size: readonly [number, number], turn: number, color: string) => void;

function paintGround(context: Context): void {
  context.clearRect(0, 0, 512, 384);
  context.fillStyle = '#dfa777';
  context.beginPath();
  context.moveTo(20, 60);
  context.bezierCurveTo(60, 0, 220, 10, 330, 20);
  context.bezierCurveTo(400, 30, 380, 110, 470, 120);
  context.bezierCurveTo(520, 180, 500, 340, 440, 350);
  context.bezierCurveTo(330, 390, 210, 370, 205, 290);
  context.bezierCurveTo(210, 200, 100, 200, 50, 150);
  context.fill();
}

function paintFigures(context: Context, blob: Blob): void {
  for (let index = 0; index < 26; index++)
    blob(
      90 + ((index * 67) % 370),
      40 + ((index * 43) % 290),
      [34, 14],
      index,
      ['#e9c39a44', '#c9875a44', '#f0d9b844'][index % 3] ?? '',
    );
  blob(80, 70, [46, 20], -0.5, '#efe6cf');
  blob(120, 100, [30, 13], -0.3, '#8d9a5c');
  blob(330, 70, [24, 40], 0.3, '#b9744a');
  blob(300, 120, [44, 18], 0.2, '#c98a6a');
  for (const [x, y, coat, arm] of [
    [232, 190, '#c9a24e', '#8a5a34'],
    [290, 220, '#5f8a7c', '#e3c9a8'],
    [330, 235, '#b5664a', '#7c4a34'],
    [400, 210, '#a8705a', '#d9b08a'],
    [440, 240, '#8c5a4a', '#c99a74'],
  ] as const) {
    blob(x, y + 30, [20, 58], 0.05, coat);
    blob(x + 9, y + 40, [8, 46], 0.1, arm);
    blob(x, y - 36, [11, 13], 0, '#e6bd98');
  }
  blob(360, 318, [86, 15], -0.05, '#e9c4a0');
  blob(282, 312, [13, 12], 0, '#d9a884');
  blob(330, 330, [70, 10], 0, '#f0e6d3');
  context.strokeStyle = '#8a5a3a';
  context.lineWidth = 4;
  for (const x of [420, 466]) {
    context.beginPath();
    context.moveTo(x, 140);
    context.lineTo(x - 8, 330);
    context.stroke();
  }
}

/** Haus zum Greif: its own mural with figures in earth colours */
export function drawGreifMural(site: WestSite): void {
  const [wall] = findWallOrFail(site, '242696315', -97, 159.2);
  const frame = frameOn(site.batch, wall);
  const { length, height } = frame;
  const picture = createClearPicture(
    paintTexture(512, 384, (context) => {
      paintGround(context);
      paintFigures(context, (x, y, [radiusX, radiusY], turn, color) => {
        context.fillStyle = color;
        context.beginPath();
        context.ellipse(x, y, radiusX, radiusY, turn, 0, 7);
        context.fill();
      });
    }),
  );
  const corner = (along: number, up: number): Position => frame.at(along * length, up * height, 0.075);
  site.batch.triangle(
    picture,
    [corner(-0.04, 0.5), corner(0.46, 0.5), corner(0.46, 0.93)],
    [0, 0, 1, 0, 1, 1],
  );
  site.batch.triangle(
    picture,
    [corner(-0.04, 0.5), corner(0.46, 0.93), corner(-0.04, 0.93)],
    [0, 0, 1, 1, 0, 1],
  );
}
