import { CanvasTexture, SRGBColorSpace, type MeshStandardMaterial } from 'three';
import { releaseCanvasAfterUpload } from '../../../rendering/canvas-memory';
import { createPlacedSurface } from '../../../rendering/materials';

/** A painted word on the sheet */
export interface Word {
  width: number;
  left: number;
  right: number;
  bottom: number;
  top: number;
  /** Width compared with the height of the letters */
  ratio: number;
}

/** All words of the street on one picture, free in front of a wall or on a board */
export class LetterBoard {
  readonly material: MeshStandardMaterial;
  readonly #pen: CanvasRenderingContext2D;
  readonly #words = new Map<string, Word>();
  #x = 4;
  #y = 4;

  constructor() {
    const sheet = document.createElement('canvas');
    sheet.width = 2048;
    sheet.height = 1024;
    const pen = sheet.getContext('2d');
    if (!pen) throw new Error('The browser does not offer a canvas to paint on');
    this.#pen = pen;
    const material = createPlacedSurface(releaseCanvasAfterUpload(new CanvasTexture(sheet)));
    if (material.map) {
      material.map.colorSpace = SRGBColorSpace;
      material.map.anisotropy = 8;
    }
    material.alphaTest = 0.42;
    this.material = material;
  }

  /** Paints the word, or returns the one that was painted before. `$` in the font stands for the size. */
  word(text: string, color: string, font: string, spacing = 0): Word {
    const key = text + color + font;
    const known = this.#words.get(key);
    if (known) return known;
    const pen = this.#pen;
    pen.font = font.replace('$', '88px');
    pen.letterSpacing = `${String(spacing)}px`;
    const width = Math.ceil(pen.measureText(text).width) + 16;
    if (this.#x + width > 2044) {
      this.#x = 4;
      this.#y += 120;
    }
    const [x, y] = [this.#x, this.#y];
    pen.fillStyle = color;
    pen.fillText(text, x + 8, y + 84);
    pen.letterSpacing = '0px';
    this.#x += width + 6;
    const word: Word = {
      width,
      left: x / 2048,
      right: (x + width) / 2048,
      bottom: 1 - (y + 114) / 1024,
      top: 1 - y / 1024,
      ratio: width / 114,
    };
    this.#words.set(key, word);
    return word;
  }
}
