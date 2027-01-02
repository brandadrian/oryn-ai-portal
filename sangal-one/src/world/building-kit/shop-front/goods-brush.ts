import type { Context } from '../../rendering/canvas-texture';

/** Paints simple shapes in one colour. */
export class GoodsBrush {
  readonly context: Context;

  constructor(context: Context) {
    this.context = context;
  }

  box(x: number, y: number, width: number, height: number, color: string): void {
    this.context.fillStyle = color;
    this.context.fillRect(x, y, width, height);
  }

  circle(x: number, y: number, radius: number, color: string): void {
    this.context.fillStyle = color;
    this.context.beginPath();
    this.context.arc(x, y, radius, 0, Math.PI * 2);
    this.context.fill();
  }

  shape(points: readonly (readonly [x: number, y: number])[], color: string): void {
    this.context.fillStyle = color;
    this.context.beginPath();
    for (const [x, y] of points) this.context.lineTo(x, y);
    this.context.fill();
  }
}

/** Entry of a list that starts again at its end. */
export const at = <Item>(items: readonly Item[], index: number): Item => items[index % items.length] as Item;
