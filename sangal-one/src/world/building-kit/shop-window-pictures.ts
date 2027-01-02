// Simple displays behind the shop windows of ordinary houses, drawn by the game itself
import type { Random } from '../../shared/random';
import type { Context, Fill } from '../rendering/canvas-texture';

export interface Brush {
  context: Context;
  fill: Fill;
  random: Random;
}

const SIZE_PX = 256;
const GOODS_COLORS = ['#8b5a48', '#5d7080', '#b59b6a', '#70805e', '#8d4a4a', '#c9bca2'];
/** Upper and lower colour of the light behind the glass */
const BACKGROUNDS = [
  ['#6e6250', '#39352d'],
  ['#5d6467', '#2c3236'],
  ['#6b5a4a', '#352b26'],
  ['#4a3a2c', '#241c17'],
  ['#6a675e', '#3a3833'],
  ['#8a8d88', '#55595a'],
] as const;
const PAINTERS = [paintShelves, paintClothes, paintBakery, paintCafe, paintGifts, paintSalon];
export const SHOP_WINDOW_KINDS = PAINTERS.length;

const colorAt = (index: number): string => GOODS_COLORS[index % GOODS_COLORS.length] ?? '';
const pickColor = (random: Random): string => colorAt(Math.floor(random() * GOODS_COLORS.length));

export function paintShopWindow(brush: Brush, kind: number): void {
  const { context, fill } = brush;
  const [upper, lower] = BACKGROUNDS[kind] ?? BACKGROUNDS[0];
  const background = context.createLinearGradient(0, 0, 0, SIZE_PX);
  background.addColorStop(0, upper);
  background.addColorStop(1, lower);
  fill(0, 0, SIZE_PX, SIZE_PX, background);
  for (let i = 0; i < 4; i++) paintLamp(brush, 32 + i * 64);
  PAINTERS[kind]?.(brush);
  fill(0, 236, SIZE_PX, 20, '#2b2621');
  paintPolygon(context, '#ffffff16', [[40, 0], [120, 0], [40, 256], [-40, 256]]); // prettier-ignore
}

function paintLamp({ context, fill }: Brush, x: number): void {
  const light = context.createRadialGradient(x, 20, 2, x, 20, 60);
  light.addColorStop(0, '#ffe2a4cc');
  light.addColorStop(1, '#ffe2a400');
  fill(x - 60, 0, 120, 90, light);
}

function paintPolygon(context: Context, color: string, points: readonly (readonly [number, number])[]): void {
  context.fillStyle = color;
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.fill();
}

function paintDisc(context: Context, color: string, [x, y, radius]: readonly [number, number, number]): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.fill();
}

/** Upper half of a disc, for bread and lampshades. */
function paintDome(context: Context, color: string, [x, y, radius]: readonly [number, number, number]): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, Math.PI, 0);
  context.fill();
}

function paintShelves({ fill, random }: Brush): void {
  for (const y of [120, 172, 224]) {
    fill(8, y, 240, 4, '#2a241d');
    for (let i = 0; i < 11; i++) {
      const height = 14 + random() * 24;
      fill(14 + i * 21, y - height, 15, height, `${pickColor(random)}bb`);
    }
  }
}

function paintClothes({ context, fill, random }: Brush): void {
  for (let i = 0; i < 3; i++) {
    const x = 44 + i * 84;
    const color = pickColor(random);
    paintDisc(context, '#d8cdbb', [x, 92, 10]);
    // prettier-ignore
    paintPolygon(context, color, [
      [x - 22, 110], [x + 22, 110], [x + 15, 160], [x + 24, 206], [x - 24, 206], [x - 15, 160],
    ]);
    fill(x - 2, 206, 4, 28, '#22201d');
  }
}

function paintBakery({ context, fill }: Brush): void {
  fill(14, 178, 228, 58, '#4a3a2c');
  for (let i = 0; i < 9; i++) paintDome(context, `${colorAt(i)}cc`, [28 + i * 25, 170, 10]);
  for (let i = 0; i < 3; i++) fill(24 + i * 76, 60, 58, 44, '#ece2cd55');
}

function paintCafe({ context, fill, random }: Brush): void {
  fill(0, 150, 256, 86, '#2e211a');
  for (let i = 0; i < 4; i++) {
    const x = 34 + i * 63;
    fill(x - 1, 0, 2, 58, '#17110d');
    paintDome(context, '#e9b765', [x, 66, 13]);
    fill(x - 20, 182, 40, 5, '#8b6238');
    fill(x - 2, 187, 4, 46, '#5a3f27');
    for (const side of [-26, 20]) fill(x + side, 164, 6, 68, '#4b2f20');
    fill(x - 6, 170, 3, 12, '#dfe6e4aa');
    fill(x + 5, 170, 3, 12, '#dfe6e4aa');
  }
  for (let i = 0; i < 22; i++) fill(8 + i * 11, 112 - random() * 16, 6, 22, `${colorAt(i)}88`);
  fill(4, 134, 248, 4, '#6b4a2c');
}

function paintGifts({ context, fill, random }: Brush): void {
  for (const [i, height] of [46, 70, 38, 58].entries()) {
    const x = 34 + i * 63;
    fill(x - 22, 236 - height, 44, height, '#d9d2c4');
    fill(x - 25, 232 - height, 50, 5, '#f1ece0');
    paintDisc(context, pickColor(random), [x - 9, 222 - height, 8]);
    fill(x + 3, 214 - height, 13, 17, colorAt(i + 2));
    context.strokeStyle = '#dcb765';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, 120, 11, 0, 7);
    context.stroke();
  }
}

function paintSalon({ context, fill }: Brush): void {
  for (let i = 0; i < 3; i++) {
    const x = 42 + i * 84;
    fill(x - 24, 62, 48, 82, '#c9d3d4');
    fill(x - 20, 66, 40, 74, '#9fb0b3');
    fill(x - 26, 148, 52, 5, '#e9e6de');
    fill(x - 13, 176, 26, 26, '#2d2f31');
    fill(x - 3, 202, 6, 30, '#77797a');
  }
  context.fillStyle = '#4f7a4a';
  for (let i = 0; i < 9; i++) {
    context.beginPath();
    context.ellipse(238 + 10 * Math.sin(i * 2), 190 - i * 6, 11, 5, i, 0, 7);
    context.fill();
  }
  fill(230, 200, 18, 34, '#b9b2a4');
}
