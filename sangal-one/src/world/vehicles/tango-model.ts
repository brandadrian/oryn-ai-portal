// A piece of the Appenzeller Bahn as a loaded model (FR-088). Shapes and names: tools/models/trains.py
import type { Object3D } from 'three';
import { paintRailCar } from './station-train';

/** Looks of models.json for the parts head, short middle part and part before the middle */
export const TANGO_LOOKS = ['train-tango-head', 'train-tango-short', 'train-tango-mid'] as const;

/** Front of the model, how far it is set back by height: [height, metres]. The lettering lies on it */
export const TANGO_NOSE: readonly (readonly [number, number])[] = [
  [0.34, 0.25],
  [0.55, 0.06],
  [0.98, 0],
  [1.16, 0.06],
  [1.6, 0.14],
  [2.2, 0.28],
  [2.78, 0.44],
  [3.2, 0.62],
  [3.42, 0.95],
];

export interface TangoDetail {
  /** Up to this distance from the camera the whole piece is shown */
  near: number;
  hasPeople: boolean;
  /** In the back half of the train: red lights, no driver, current collector folded */
  isBack: boolean;
}

export class TangoCar {
  readonly root: Object3D;
  readonly #near: number;
  readonly #full: Object3D;
  readonly #far: Object3D;
  readonly #yellow: Object3D | undefined;

  constructor(model: Object3D, { near, hasPeople, isBack }: TangoDetail) {
    const { full, far } = paintRailCar(model);
    this.root = model;
    this.#near = near;
    this.#full = full;
    this.#far = far;
    this.#yellow = full.getObjectByName('yellow');
    const shown: Record<string, boolean> = {
      people: hasPeople,
      driver: !isBack,
      'lamp-front': !isBack,
      'lamp-tail': isBack,
      'pan-up': !isBack,
      'pan-down': isBack,
    };
    for (const [name, isShown] of Object.entries(shown))
      if (!isShown) full.getObjectByName(name)?.removeFromParent();
    this.update(0);
  }

  /** The strip that tells the two halves of the train apart */
  showYellow(isYellow: boolean): void {
    if (this.#yellow) this.#yellow.visible = isYellow;
  }

  update(distance: number): void {
    this.#full.visible = distance < this.#near;
    this.#far.visible = !this.#full.visible;
  }
}
