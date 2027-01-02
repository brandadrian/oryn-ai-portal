import type { Point } from '../../shared/geometry';
import type { Area } from './area';

/** A point on the canvas in pixels, usually measured from its middle. */
export interface CanvasPoint {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

const MIN_SCALE = 0.075;
const MAX_SCALE = 2.4;
const FIRST_SCALE = 1.1;

/** The part of the city that the large map shows. */
export class MapView {
  x = 0;
  z = 0;
  /** Pixels per metre */
  scale = FIRST_SCALE;

  centreOn({ x, z }: Point): void {
    this.x = x;
    this.z = z;
  }

  /** Zooms by a factor, the place under `fixed` stays where it is. */
  zoom(factor: number, fixed: CanvasPoint): void {
    const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, this.scale * factor));
    this.x += fixed.x / this.scale - fixed.x / scale;
    this.z += fixed.y / this.scale - fixed.y / scale;
    this.scale = scale;
  }

  /** The map follows the finger. */
  drag(from: CanvasPoint, to: CanvasPoint): void {
    this.x -= (to.x - from.x) / this.scale;
    this.z -= (to.y - from.y) / this.scale;
  }

  placeAt({ x, y }: CanvasPoint): Point {
    return { x: this.x + x / this.scale, z: this.z + y / this.scale };
  }

  /** Position on a canvas of this size, measured from its upper left corner. */
  positionOf(place: Point, { width, height }: Size): CanvasPoint {
    return {
      x: width / 2 + (place.x - this.x) * this.scale,
      y: height / 2 + (place.z - this.z) * this.scale,
    };
  }

  visibleArea({ width, height }: Size): Area {
    const halfWidth = width / 2 / this.scale;
    const halfHeight = height / 2 / this.scale;
    return {
      west: this.x - halfWidth,
      east: this.x + halfWidth,
      north: this.z - halfHeight,
      south: this.z + halfHeight,
    };
  }
}

/** Where a pointer is on a canvas that is fitted into `box` without being stretched, from its middle. */
export function pointOnCanvas(
  pointer: CanvasPoint,
  box: Size & { left: number; top: number },
  canvas: Size,
): CanvasPoint {
  const ratio = Math.min(box.width / canvas.width, box.height / canvas.height);
  return {
    x: (pointer.x - box.left - (box.width - canvas.width * ratio) / 2) / ratio - canvas.width / 2,
    y: (pointer.y - box.top - (box.height - canvas.height * ratio) / 2) / ratio - canvas.height / 2,
  };
}
