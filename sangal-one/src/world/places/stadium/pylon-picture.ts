// Picture of the advertising column. The signs above the shops show single fields of it, so they need no picture
import type { CanvasTexture } from 'three';
import type { StadiumContent } from '../../../content/schemas/stadium';
import { paintTexture } from '../../rendering/canvas-texture';
import type { Uv } from '../place-kit/colored-faces';

const SIZE = { width: 256, height: 768 };
const TITLE_HEIGHT = 112;
/** Wide fields on top, below them two columns */
const WIDE = { count: 2, top: 120, height: 52, step: 58 };
const SMALL = { top: 238, height: 42, step: 48 };
const MARGIN = 6;
/** Share of the picture that belongs to the title on top */
export const TITLE_SHARE = TITLE_HEIGHT / SIZE.height;

interface Field {
  x: number;
  y: number;
  width: number;
  height: number;
}

function fieldOf(index: number): Field {
  const { width } = SIZE;
  if (index < WIDE.count)
    return {
      x: MARGIN,
      y: WIDE.top + index * WIDE.step,
      width: width - 2 * MARGIN,
      height: WIDE.height,
    };
  const place = index - WIDE.count;
  const half = width / 2;
  return {
    x: (place % 2) * half + MARGIN / (place % 2 ? 2 : 1),
    y: SMALL.top + Math.floor(place / 2) * SMALL.step,
    width: half - MARGIN * 1.5,
    height: SMALL.height,
  };
}

/** Corners of one field on the picture: lower left, lower right, upper right, upper left */
export function fieldCorners(index: number): readonly [Uv, Uv, Uv, Uv] {
  const { x, y, width, height } = fieldOf(index);
  const [left, right] = [x / SIZE.width, (x + width) / SIZE.width];
  const [top, bottom] = [1 - y / SIZE.height, 1 - (y + height) / SIZE.height];
  return [
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top],
  ];
}

export const paintPylon = ({ pylonTitle, pylonShops }: StadiumContent): CanvasTexture =>
  paintTexture(SIZE.width, SIZE.height, (context, fill) => {
    fill(0, 0, SIZE.width, SIZE.height, '#e4e5e1');
    fill(0, 0, SIZE.width, TITLE_HEIGHT, '#ffffff');
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#1f4fa0';
    context.font = 'italic bold 46px Arial';
    pylonTitle.forEach((word, line) => {
      context.fillText(word, SIZE.width / 2, TITLE_HEIGHT * (0.29 + line * 0.44), SIZE.width - 20);
    });
    pylonShops.forEach(([name, ground, letters], index) => {
      const { x, y, width, height } = fieldOf(index);
      fill(x, y, width, height, ground);
      context.fillStyle = letters;
      context.font = `bold ${index < WIDE.count ? 44 : 23}px Arial`;
      context.fillText(name, x + width / 2, y + height / 2 + 1, width - 10);
    });
  });
