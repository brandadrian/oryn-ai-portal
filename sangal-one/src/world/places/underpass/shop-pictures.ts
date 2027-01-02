// One picture with all shop fronts and the poster wall, two beside each other and four rows
import type { Texture } from 'three';
import type {
  PosterContent,
  ShopFrontContent,
  UnderpassesContent,
} from '../../../content/schemas/underpasses';
import type { Random } from '../../../shared/random';
import { pictureArea, type UvCorners } from '../../building-kit/face-batch';
import { createFill, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { paintInterior } from './shop-interiors';

const PICTURE_SIZE = 2048;
const FRONT_WIDTH = 1024;
const FRONT_HEIGHT = 512;
const SIGN_HEIGHT = 92;
export const POSTER_WALL = 'posters';
const POSTER_PLACE = 7;

const placeOf = (index: number) => ({ column: index % 2, row: index >> 1 });

export function paintShopPictures(
  { shopFronts, posters }: UnderpassesContent,
  random: Random,
  scale: number,
): Texture {
  const size = PICTURE_SIZE * scale;
  const texture = paintTexture(size, size, (context) => {
    context.scale(scale, scale);
    shopFronts.forEach((front, index) => {
      paintInPlace(context, index, (fill) => {
        paintShopFront(context, fill, front, random);
      });
    });
    paintInPlace(context, POSTER_PLACE, (fill) => {
      paintPosterWall(context, fill, posters);
    });
  });
  texture.anisotropy = 8;
  return texture;
}

/** Part of the big picture that shows a front. Shares from 0 to 1, from the left and from the top. */
export function frontArea(
  shopFronts: readonly ShopFrontContent[],
  name: string,
  top: number,
  bottom: number,
): UvCorners | null {
  const index = name === POSTER_WALL ? POSTER_PLACE : shopFronts.findIndex((front) => front.name === name);
  if (index < 0) return null;
  const { column, row } = placeOf(index);
  const left = column * 0.5;
  const upper = 1 - row * 0.25;
  return pictureArea(left, upper - 0.25 * bottom, left + 0.5, upper - 0.25 * top);
}

function paintInPlace(context: Context, index: number, paint: (fill: Fill) => void): void {
  const { column, row } = placeOf(index);
  context.save();
  context.translate(column * FRONT_WIDTH, row * FRONT_HEIGHT);
  context.beginPath();
  context.rect(0, 0, FRONT_WIDTH, FRONT_HEIGHT);
  context.clip();
  paint(createFill(context));
  context.restore();
}

function paintShopFront(context: Context, fill: Fill, front: ShopFrontContent, random: Random): void {
  fill(0, 0, FRONT_WIDTH, FRONT_HEIGHT, '#262b2e');
  const light = context.createLinearGradient(0, SIGN_HEIGHT, 0, FRONT_HEIGHT);
  light.addColorStop(0, '#fff1d2');
  light.addColorStop(0.7, '#dcb98a');
  light.addColorStop(1, '#8d6d4c');
  fill(0, SIGN_HEIGHT, FRONT_WIDTH, FRONT_HEIGHT - SIGN_HEIGHT, light);
  paintInterior({ context, fill, random }, front);
  paintLamps(context, fill);
  paintReflections(context);

  fill(0, 0, FRONT_WIDTH, SIGN_HEIGHT, front.signColor);
  fill(0, SIGN_HEIGHT - 6, FRONT_WIDTH, 6, '#00000030');
  context.fillStyle = front.textColor;
  context.font = 'bold 62px Arial';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(front.name, FRONT_WIDTH / 2, 47, 940);
}

function paintLamps(context: Context, fill: Fill): void {
  const radius = 90;
  for (let x = 110; x < 1000; x += 200) {
    fill(x - 1, SIGN_HEIGHT, 3, 26, '#3a3d3e');
    const y = SIGN_HEIGHT + 34;
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, '#fff6dccc');
    glow.addColorStop(1, '#fff6dc00');
    fill(x - radius, y - radius, radius * 2, radius * 2, glow);
    fill(x - 15, SIGN_HEIGHT + 24, 30, 10, '#3a3d3e');
  }
}

/** Slanted stripes of light on the glass. */
function paintReflections(context: Context): void {
  context.globalAlpha = 0.1;
  context.fillStyle = '#fff';
  for (const x of [120, 520, 800]) {
    context.beginPath();
    context.moveTo(x, FRONT_HEIGHT);
    context.lineTo(x + 210, SIGN_HEIGHT);
    context.lineTo(x + 290, SIGN_HEIGHT);
    context.lineTo(x + 80, FRONT_HEIGHT);
    context.fill();
  }
  context.globalAlpha = 1;
}

const POSTER_MOTIFS: Record<PosterContent['motif'], (context: Context, fill: Fill, color: string) => void> = {
  sun(context, _fill, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(148, 230, 88, 0, 7);
    context.fill();
  },
  mountains(context, fill, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(0, 360);
    context.lineTo(110, 190);
    context.lineTo(170, 265);
    context.lineTo(215, 215);
    context.lineTo(296, 360);
    context.fill();
    fill(0, 360, 296, 117, '#1f4f45');
  },
  books(_context, fill, color) {
    for (let i = 0; i < 5; i++) fill(48 + i * 42, 150, 30, 190, color);
  },
};

function paintPosterWall(context: Context, fill: Fill, posters: readonly PosterContent[]): void {
  fill(0, 0, FRONT_WIDTH, FRONT_HEIGHT, '#d9d4c9');
  posters.forEach((poster, index) => {
    context.save();
    context.translate(34 + index * 330, 0);
    fill(-9, 26, 314, 460, '#6f7477');
    fill(0, 35, 296, 442, poster.color);
    POSTER_MOTIFS[poster.motif](context, fill, poster.motifColor);
    context.fillStyle = poster.textColor;
    context.font = 'bold 42px Arial';
    context.textAlign = 'center';
    context.fillText(poster.title, 148, 100, 270);
    fill(40, 410, 216, 9, poster.motifColor);
    fill(70, 432, 156, 7, poster.motifColor);
    context.restore();
  });
}
