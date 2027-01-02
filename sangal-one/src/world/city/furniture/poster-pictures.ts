import type { MeshStandardMaterial } from 'three';
import type { PosterContent, PostersContent } from '../../../content/schemas/posters';
import { paintTexture, type Context } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';

/** The sheet on which the shapes of a poster are drawn */
const SHEET = { width: 300, height: 430 } as const;
const PIXELS_PER_UNIT = 1.28;
/** Pictures in one row of the common texture */
const COLUMNS = 4;

/** Left, bottom, right and top edge of one poster in the common picture, from 0 to 1 */
export type PosterArea = readonly [left: number, bottom: number, right: number, top: number];

export function posterArea(index: number, count: number): PosterArea {
  const columns = Math.min(COLUMNS, count);
  const rows = Math.ceil(count / COLUMNS);
  const column = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  return [column / columns, 1 - (row + 1) / rows, (column + 1) / columns, 1 - row / rows];
}

function paintPoster(context: Context, { title, lines, background, ink, shapes }: PosterContent): void {
  context.fillStyle = background;
  context.fillRect(0, 0, SHEET.width, SHEET.height);
  for (const { path, color } of shapes) {
    context.fillStyle = color;
    context.fill(new Path2D(path));
  }
  context.fillStyle = ink;
  context.textAlign = 'center';
  context.font = '900 44px Arial Black,Arial';
  context.fillText(title, SHEET.width / 2, 62, SHEET.width - 32);
  context.font = 'bold 19px Arial';
  lines.forEach((line, i) => {
    context.fillText(line, SHEET.width / 2, 380 + i * 26, SHEET.width - 32);
  });
}

/** All posters of the year in one picture, and where each one is in it */
export interface PosterSheet {
  material: MeshStandardMaterial;
  areaOf: (id: string) => PosterArea;
}

export function createPosterSheet({ posters }: PostersContent): PosterSheet {
  const columns = Math.min(COLUMNS, posters.length);
  const rows = Math.ceil(posters.length / COLUMNS);
  const width = Math.round(SHEET.width * PIXELS_PER_UNIT);
  const height = Math.round(SHEET.height * PIXELS_PER_UNIT);
  const picture = paintTexture(columns * width, rows * height, (context) => {
    posters.forEach((poster, i) => {
      context.save();
      context.translate((i % COLUMNS) * width, Math.floor(i / COLUMNS) * height);
      context.beginPath();
      context.rect(0, 0, width, height);
      context.clip();
      context.scale(PIXELS_PER_UNIT, PIXELS_PER_UNIT);
      paintPoster(context, poster);
      context.restore();
    });
  });
  return {
    material: createPlacedSurface(picture),
    areaOf: (id) =>
      posterArea(
        posters.findIndex((poster) => poster.id === id),
        posters.length,
      ),
  };
}
