import type { CanvasPoint, MapView } from './map-view';

/** A finger that moves less than this many pixels taps */
const TAP_LIMIT = 7;
const NEVER_A_TAP = 99;

const gapBetween = (first: CanvasPoint, second: CanvasPoint): number =>
  Math.hypot(first.x - second.x, first.y - second.y);

/** Turns mouse and fingers on the map into dragging, zooming and tapping. Points count from the middle. */
export class MapGesture {
  readonly #view: MapView;
  readonly #fingers = new Map<number, CanvasPoint>();
  #moved = 0;
  #gap = 0;
  #canTap = false;

  constructor(view: MapView) {
    this.#view = view;
  }

  press(id: number, point: CanvasPoint): void {
    this.#fingers.set(id, point);
    if (this.#fingers.size === 1) {
      this.#moved = 0;
      this.#canTap = true;
    } else {
      this.#moved = NEVER_A_TAP;
      this.#gap = 0;
    }
  }

  /** Returns true if the map has to be drawn again. */
  move(id: number, point: CanvasPoint): boolean {
    const before = this.#fingers.get(id);
    if (!before) return false;
    this.#fingers.set(id, point);
    return this.#fingers.size === 1 ? this.#drag(before, point) : this.#pinch();
  }

  /** Returns true if this was a tap. */
  release(id: number): boolean {
    const wasPressed = this.#fingers.delete(id);
    if (!wasPressed || this.#fingers.size > 0 || !this.#canTap) return false;
    this.#canTap = false;
    return this.#moved <= TAP_LIMIT;
  }

  cancel(id: number): void {
    this.#fingers.delete(id);
    this.#canTap = false;
  }

  #drag(from: CanvasPoint, to: CanvasPoint): boolean {
    this.#moved += gapBetween(from, to);
    if (this.#moved <= TAP_LIMIT) return false;
    this.#view.drag(from, to);
    return true;
  }

  #pinch(): boolean {
    const [first, second] = [...this.#fingers.values()];
    if (!first || !second) return false;
    const gap = gapBetween(first, second);
    const before = this.#gap;
    this.#gap = gap;
    if (!before) return false;
    this.#view.zoom(gap / before, { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 });
    return true;
  }
}
