import { CanvasTexture, SRGBColorSpace, type MeshStandardMaterial } from 'three';
import { releaseCanvasAfterUpload } from '../rendering/canvas-memory';
import type { Context } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';
import { drawWallPicture, type PictureArea } from './picture-area';
import type { WallFrame, WallPlace } from './wall-frame';

const SHEET_PX = 2048;
const ROW_PX = 76;
const GAP_PX = 4;
const LONGEST_TEXT_PX = 1400;
/** Free space beside the letters, more of it on a coloured board */
const MARGIN_PX = { clear: 12, board: 40 };
const DEFAULT_FONT = 'bold 56px Arial';

export interface Lettering {
  text: string;
  color: string;
  /** Font for the canvas, its size is at most the height of a row */
  font?: string;
  /** Colour of the board behind the letters, left out for single letters on the wall */
  board?: string;
}

interface LetterPicture {
  area: PictureArea;
  /** Width compared with the height */
  ratio: number;
}

/** Rows of text of equal height on one picture. The width follows from the text, a SignSheet has boards of a fixed size. */
export class LetterSheet {
  readonly material: MeshStandardMaterial;
  readonly #context: Context;
  readonly #known = new Map<string, LetterPicture>();
  #x = 0;
  #y = 0;

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SHEET_PX;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The browser does not offer a canvas to paint on');
    this.#context = context;
    const texture = releaseCanvasAfterUpload(new CanvasTexture(canvas));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    this.material = createPlacedSurface(texture);
    this.material.alphaTest = 0.4;
  }

  /** Paints a picture that is one row high, or returns the one that was painted with the same key. */
  add(key: string, width: number, paint: (context: Context, width: number, height: number) => void) {
    const known = this.#known.get(key);
    if (known) return known;
    if (this.#x + width > SHEET_PX) {
      this.#x = 0;
      this.#y += ROW_PX + GAP_PX;
      if (this.#y + ROW_PX > SHEET_PX) console.warn('Letter sheet is full');
    }
    const [left, top] = [this.#x, this.#y];
    const context = this.#context;
    context.save();
    context.beginPath();
    context.rect(left, top, width, ROW_PX);
    context.clip();
    context.translate(left, top);
    paint(context, width, ROW_PX);
    context.restore();
    this.#x += width + GAP_PX;
    const area = {
      left: left / SHEET_PX,
      right: (left + width) / SHEET_PX,
      top: 1 - top / SHEET_PX,
      bottom: 1 - (top + ROW_PX) / SHEET_PX,
    };
    const picture: LetterPicture = { area, ratio: width / ROW_PX };
    this.#known.set(key, picture);
    return picture;
  }

  addText({ text, color, font = DEFAULT_FONT, board }: Lettering): LetterPicture {
    const context = this.#context;
    context.font = font;
    const margin = board ? MARGIN_PX.board : MARGIN_PX.clear;
    const width = Math.ceil(Math.min(LONGEST_TEXT_PX, context.measureText(text).width + margin));
    return this.add([text, color, font, board].join('|'), width, (picture, widthPx, heightPx) => {
      if (board) {
        picture.fillStyle = board;
        picture.fillRect(0, 0, widthPx, heightPx);
      }
      picture.fillStyle = color;
      picture.font = font;
      picture.textAlign = 'center';
      picture.textBaseline = 'middle';
      picture.fillText(text, widthPx / 2, heightPx / 2 + 3);
    });
  }

  /** Text on a wall, `place` is its middle. Text that is wider than `longest` is drawn smaller. */
  draw(frame: WallFrame, lettering: Lettering, place: WallPlace, height: number, longest = Infinity): void {
    const { area, ratio } = this.addText(lettering);
    const width = Math.min(longest, height * ratio);
    drawWallPicture(frame, { material: this.material, area }, place, [width, width / ratio]);
  }
}
