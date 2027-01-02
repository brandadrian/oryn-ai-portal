import { CanvasTexture, DoubleSide, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { releaseCanvasAfterUpload } from './canvas-memory';
import type { Context } from './canvas-texture';

/** Part of a sheet, all values between 0 and 1. `y` is the lower edge. */
export interface SheetPlace {
  material: MeshStandardMaterial;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Row {
  height: number;
  /** Where the next picture begins */
  x: number;
  y: number;
}

interface Sheet {
  context: Context;
  material: MeshStandardMaterial;
  rows: Row[];
  /** Where the next row begins */
  y: number;
}

/** Empty edge around every picture */
const EDGE_PX = 2;

/** Copies many small pictures to a few large ones, so that everything on them is drawn in one go. */
export class PictureSheets {
  readonly #sizePx: number;
  readonly #scale: number;
  #sheet: Sheet | undefined;

  constructor(sizePx: number, scale: number) {
    this.#sizePx = sizePx;
    this.#scale = scale;
  }

  add(picture: HTMLCanvasElement): SheetPlace {
    const width = Math.round(picture.width * this.#scale);
    const height = Math.round(picture.height * this.#scale);
    const { sheet, row } = this.#findRow(width + 2 * EDGE_PX, height + 2 * EDGE_PX);
    const [x, y] = [row.x + EDGE_PX, row.y + EDGE_PX];
    row.x += width + 2 * EDGE_PX;
    // Drawn larger below, so that nothing of the neighbours shines in when the sheet is made smaller
    sheet.context.drawImage(picture, x - EDGE_PX, y - EDGE_PX, width + 2 * EDGE_PX, height + 2 * EDGE_PX);
    sheet.context.drawImage(picture, x, y, width, height);
    return {
      material: sheet.material,
      x: x / this.#sizePx,
      y: 1 - (y + height) / this.#sizePx,
      width: width / this.#sizePx,
      height: height / this.#sizePx,
    };
  }

  /** Pictures of the same height stand side by side. */
  #findRow(width: number, height: number): { sheet: Sheet; row: Row } {
    const isFull = !this.#sheet || this.#sheet.y + height > this.#sizePx;
    const known = this.#sheet?.rows.find((row) => row.height === height && row.x + width <= this.#sizePx);
    if (this.#sheet && known) return { sheet: this.#sheet, row: known };
    const sheet = this.#sheet && !isFull ? this.#sheet : createSheet(this.#sizePx);
    this.#sheet = sheet;
    const row = { height, x: 0, y: sheet.y };
    sheet.rows.push(row);
    sheet.y += height;
    return { sheet, row };
  }
}

function createSheet(sizePx: number): Sheet {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = sizePx;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser does not offer a canvas to paint on');
  const map = releaseCanvasAfterUpload(new CanvasTexture(canvas));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return {
    context,
    material: new MeshStandardMaterial({ map, vertexColors: true, side: DoubleSide }),
    rows: [],
    y: 0,
  };
}
