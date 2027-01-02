import type { CanvasPoint, Size } from './map-view';

const MARGIN = 20;
/** Lines of text may come a little closer than their full height */
const LINE_SHARE = 0.6;

/** Keeps names on the map from covering each other. Who asks first gets the space. */
export class LabelSpace {
  readonly #canvas: Size;
  readonly #used: (CanvasPoint & { halfWidth: number; height: number })[] = [];

  constructor(canvas: Size) {
    this.#canvas = canvas;
  }

  /** Returns false if the name is outside of the map or the space is taken. */
  take({ x, y }: CanvasPoint, halfWidth: number, height: number): boolean {
    const { width, height: bottom } = this.#canvas;
    const isOutside = x < -MARGIN || y < 0 || x > width + MARGIN || y > bottom;
    const isTaken = this.#used.some(
      (other) =>
        Math.abs(other.x - x) < other.halfWidth + halfWidth &&
        Math.abs(other.y - y) < (other.height + height) * LINE_SHARE,
    );
    if (isOutside || isTaken) return false;
    this.#used.push({ x, y, halfWidth, height });
    return true;
  }
}
