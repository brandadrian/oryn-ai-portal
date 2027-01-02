import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import type { Random } from '../../shared/random';
import { releaseCanvasAfterUpload } from './canvas-memory';

export type Context = CanvasRenderingContext2D;
/** Fills a rectangle with one colour */
export type Fill = (
  x: number,
  y: number,
  width: number,
  height: number,
  style: string | CanvasGradient,
) => void;
export type Paint = (context: Context, fill: Fill, width: number, height: number) => void;

/** Paints a repeating picture. `keepCanvas` is for pictures that are painted again later. */
export function paintTexture(
  width: number,
  height: number,
  paint: Paint,
  { keepCanvas = false } = {},
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser does not offer a canvas to paint on');
  paint(context, createFill(context), width, height);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return keepCanvas ? texture : releaseCanvasAfterUpload(texture);
}

export const createFill =
  (context: Context): Fill =>
  (x, y, width, height, style) => {
    context.fillStyle = style;
    context.fillRect(x, y, width, height);
  };

/** Makes every pixel a little lighter or darker, so that a surface does not look like plastic. */
export function addGrain(context: Context, strength: number, random: Random): void {
  const picture = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  const values = picture.data;
  for (let pixel = 0; pixel < values.length; pixel += 4) {
    const change = (random() - 0.5) * strength;
    for (let channel = pixel; channel < pixel + 3; channel++)
      values[channel] = (values[channel] ?? 0) + change;
  }
  context.putImageData(picture, 0, 0);
}
