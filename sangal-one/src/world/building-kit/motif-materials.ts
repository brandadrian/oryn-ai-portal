import type { MeshStandardMaterial } from 'three';
import { paintTexture } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';
import { paintMotif, MOTIF_PX, type MotifColors } from './motif-pictures';

const GOLD = '#d9ac45';

/** Painted and carved panels below the windows of oriels. */
export class MotifMaterials {
  readonly #known = new Map<string, MeshStandardMaterial>();

  get(name: string, ground: string, ink: string, gold = GOLD): MeshStandardMaterial {
    const key = name + ground + ink;
    let material = this.#known.get(key);
    if (!material) {
      const colors: MotifColors = { ground, ink, gold };
      material = createPlacedSurface(
        paintTexture(MOTIF_PX.width, MOTIF_PX.height, (context) => {
          paintMotif(context, name, colors);
        }),
      );
      this.#known.set(key, material);
    }
    return material;
  }

  /** A house may bring its own picture. It is used wherever this name and these colours are asked for. */
  add(name: string, ground: string, ink: string, material: MeshStandardMaterial): void {
    this.#known.set(name + ground + ink, material);
  }
}
