import type { MeshStandardMaterial, Texture } from 'three';
import { paintTexture } from '../rendering/canvas-texture';
import { releaseCanvas } from '../rendering/canvas-memory';
import { createPlacedSurface } from '../rendering/materials';

const WIDTH_PX = 512;
const HEIGHT_PX = 64;
const CREAM = '#fff4dc';

/** Painted name boards, 8 times as wide as high. The same text on the same colour is painted only once. */
export class SignMaterials {
  readonly #known = new Map<string, MeshStandardMaterial>();

  get(text: string, color: string, textColor = CREAM): MeshStandardMaterial {
    const key = text + color;
    const known = this.#known.get(key);
    if (known) return known;
    const material = createPlacedSurface(
      paintTexture(WIDTH_PX, HEIGHT_PX, (context, fill) => {
        fill(0, 0, WIDTH_PX, HEIGHT_PX, color);
        context.fillStyle = textColor;
        context.font = 'bold 42px Georgia';
        context.textAlign = 'center';
        context.fillText(text, WIDTH_PX / 2, 46, 490);
      }),
    );
    this.#known.set(key, material);
    return material;
  }

  /**
   * Forgets the signs that no surface uses any more, because they were copied to a shared picture.
   * They are painted again when they are needed. Their canvases took more than 100 MB on a phone.
   */
  release(isInUse: (texture: Texture) => boolean): void {
    for (const [key, { map }] of this.#known) {
      if (!map || isInUse(map)) continue;
      this.#known.delete(key);
      releaseCanvas(map.image as HTMLCanvasElement);
    }
  }
}
