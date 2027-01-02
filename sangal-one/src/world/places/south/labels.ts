import type { MeshStandardMaterial } from 'three';
import { paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

/** Look of a label: size of the picture, border, share of the height for the letters, font */
export interface LabelLook {
  w?: number;
  h?: number;
  border?: string;
  size?: number;
  style?: string;
  font?: string;
}

const WIDTH_PX = 512;
const HEIGHT_PX = 128;
const BORDER = 0.06;
const MARGIN = 0.05;
const MARGINS = 0.1;
const LETTERS = 0.7;
const MIDDLE = 0.53;
const TEXT_WIDTH = 0.92;

/** Plain letters on a colour (street sign, enamel), painted once per text. Also used by the Mühlegg. */
export class Labels {
  readonly #known = new Map<string, MeshStandardMaterial>();

  /** `ground` 0 leaves the picture clear */
  get(text: string, ground: string | 0, ink: string, look: LabelLook = {}): MeshStandardMaterial {
    const key = `${text}${ground}${ink}`;
    let material = this.#known.get(key);
    if (!material) {
      material = createSurface(paintLabel(text, [ground, ink], look));
      this.#known.set(key, material);
    }
    return material;
  }

  /** Letters without ground */
  getClear(text: string, ink: string, look?: LabelLook): MeshStandardMaterial {
    const key = `${text}|${ink}`;
    let material = this.#known.get(key);
    if (!material) {
      material = Object.assign(this.get(`${text} `, 0, ink, look), { transparent: true, depthWrite: false });
      this.#known.set(key, material);
    }
    return material;
  }
}

function paintLabel(text: string, [ground, ink]: readonly [string | 0, string], look: LabelLook) {
  return paintTexture(look.w ?? WIDTH_PX, look.h ?? HEIGHT_PX, (context, fill, width, height) => {
    if (ground) fill(0, 0, width, height, ground);
    if (look.border) {
      context.strokeStyle = look.border;
      context.lineWidth = height * BORDER;
      context.strokeRect(
        height * MARGIN,
        height * MARGIN,
        width - height * MARGINS,
        height - height * MARGINS,
      );
    }
    context.fillStyle = ink;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const lines = text.split('\n');
    const size = (height / lines.length) * (look.size ?? LETTERS);
    context.font = `${look.style ?? 'bold'} ${size}px ${look.font ?? 'Arial, Helvetica, sans-serif'}`;
    lines.forEach((line, index) => {
      context.fillText(line, width / 2, (height * (index + MIDDLE)) / lines.length, width * TEXT_WIDTH);
    });
  });
}
