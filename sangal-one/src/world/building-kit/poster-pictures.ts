import type { MeshStandardMaterial } from 'three';
import type { PosterContent, PostersContent } from '../../content/schemas/posters';
import type { Position } from '../../shared/geometry';
import { paintTexture, type Context } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';
import type { CityBatch } from './city-batch';

/** The sheet on which the shapes of a poster are drawn */
const SHEET = { width: 300, height: 430 } as const;
/** Pixels for one unit of the sheet. `small`: on a phone all posters together take no more than the three of the sample */
const SHARPNESS = { large: 1.28, small: 0.55 } as const;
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
  /** Posters that hang in the shop windows */
  shopWindows: readonly string[];
}

export function createPosterSheet({ posters, shopWindows }: PostersContent, isLarge: boolean): PosterSheet {
  const sharpness = isLarge ? SHARPNESS.large : SHARPNESS.small;
  const columns = Math.min(COLUMNS, posters.length);
  const rows = Math.ceil(posters.length / COLUMNS);
  const width = Math.round(SHEET.width * sharpness);
  const height = Math.round(SHEET.height * sharpness);
  const picture = paintTexture(columns * width, rows * height, (context) => {
    posters.forEach((poster, i) => {
      context.save();
      context.translate((i % COLUMNS) * width, Math.floor(i / COLUMNS) * height);
      context.beginPath();
      context.rect(0, 0, width, height);
      context.clip();
      context.scale(sharpness, sharpness);
      paintPoster(context, poster);
      context.restore();
    });
  });
  return {
    shopWindows,
    material: createPlacedSurface(picture),
    areaOf: (id) =>
      posterArea(
        posters.findIndex((poster) => poster.id === id),
        posters.length,
      ),
  };
}

/** Height of a poster that is one metre wide */
export const POSTER_HEIGHT = SHEET.height / SHEET.width;

/** One flat poster. `at` is its middle, `turn` the direction it faces and `out` its distance from there. */
export function drawPosterFace(
  batch: CityBatch,
  { material, areaOf }: PosterSheet,
  id: string,
  { at: [x, y, z], turn, width, out }: { at: Position; turn: number; width: number; out: number },
): void {
  const distance = out + 0.006;
  const corner = (along: number, up: number): Position => [
    x + Math.cos(turn) * along * width + Math.sin(turn) * distance,
    y + up * width * POSTER_HEIGHT,
    z - Math.sin(turn) * along * width + Math.cos(turn) * distance,
  ];
  batch.picture(
    material,
    [corner(-0.5, -0.5), corner(0.5, -0.5), corner(0.5, 0.5), corner(-0.5, 0.5)],
    areaOf(id),
  );
}
