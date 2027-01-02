import { CanvasTexture, SRGBColorSpace, type MeshStandardMaterial } from 'three';
import { releaseCanvasAfterUpload } from '../rendering/canvas-memory';
import type { Context } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';
import type { PictureArea } from './picture-area';

const PIXELS_PER_METRE = 110;
const PADDING_PX = 4;
const LINE_MIDDLE = 0.53;

export type SignFont = 'sans' | 'serif' | 'script';
const FONTS: Record<SignFont, (size: number) => string> = {
  sans: (size) => `bold ${size}px Arial, sans-serif`,
  serif: (size) => `bold ${size}px Georgia, serif`,
  script: (size) => `italic bold ${size}px Georgia, serif`,
};

export interface SignText {
  text: string;
  /** Without a colour the background stays clear */
  color?: string | null | undefined;
  textColor: string;
  font?: SignFont | undefined;
  /** Size in metres */
  width: number;
  height: number;
}

/** Paints in pixels from the top left corner. */
type Paint = (context: Context, width: number, height: number) => void;

/** All lettering of a place shares one picture, so that it costs one draw call. */
export class SignSheet {
  readonly material: MeshStandardMaterial;
  readonly #context: Context;
  readonly #known = new Map<string, PictureArea>();
  #x = 0;
  #y = 0;
  #rowHeight = 0;

  constructor(widthPx: number, heightPx: number) {
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The browser does not offer a canvas to paint on');
    this.#context = context;
    const texture = releaseCanvasAfterUpload(new CanvasTexture(canvas));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    this.material = createPlacedSurface(texture);
    this.material.alphaTest = 0.4;
    // Any value below 1 keeps the sheet from being copied to another one when the old town is joined
    this.material.roughness = 0.9;
  }

  /** Paints a picture of this size in metres, or returns the one that was painted with the same key. */
  add(key: string, [width, height]: readonly [width: number, height: number], paint: Paint): PictureArea {
    const known = this.#known.get(key);
    if (known) return known;
    const context = this.#context;
    const { width: sheetWidth, height: sheetHeight } = context.canvas;
    const [widthPx, heightPx] = [Math.round(width * PIXELS_PER_METRE), Math.round(height * PIXELS_PER_METRE)];
    const [left, top] = this.#reserve(widthPx, heightPx);
    context.save();
    context.translate(left, top);
    paint(context, widthPx, heightPx);
    context.restore();
    const area = {
      left: left / sheetWidth,
      right: (left + widthPx) / sheetWidth,
      top: 1 - top / sheetHeight,
      bottom: 1 - (top + heightPx) / sheetHeight,
    };
    this.#known.set(key, area);
    return area;
  }

  /** One or more lines of text in the middle of a board. */
  addText(sign: SignText): PictureArea {
    const { text, color, textColor, font = 'sans', width, height } = sign;
    const key = [text, color, textColor, font, width, height].join('|');
    return this.add(key, [width, height], (context, widthPx, heightPx) => {
      if (color) {
        context.fillStyle = color;
        context.fillRect(-2, -2, widthPx + 4, heightPx + 4);
      }
      const lines = text.split('\n');
      const lineHeight = heightPx / lines.length;
      context.fillStyle = textColor;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = FONTS[font](Math.round(lineHeight * 0.74));
      for (const [index, line] of lines.entries())
        context.fillText(line, widthPx / 2, (index + LINE_MIDDLE) * lineHeight, widthPx * 0.92);
    });
  }

  /** Free place from left to right, then in the next row. */
  #reserve(widthPx: number, heightPx: number): [left: number, top: number] {
    const [width, height] = [widthPx + 2 * PADDING_PX, heightPx + 2 * PADDING_PX];
    const { canvas } = this.#context;
    if (this.#x + width > canvas.width) {
      this.#x = 0;
      this.#y += this.#rowHeight;
      this.#rowHeight = 0;
    }
    const place: [number, number] = [this.#x + PADDING_PX, this.#y + PADDING_PX];
    this.#x += width;
    this.#rowHeight = Math.max(this.#rowHeight, height);
    if (this.#y + height > canvas.height) console.warn('Sign sheet is full');
    return place;
  }
}
