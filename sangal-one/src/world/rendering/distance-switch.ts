// Shows things only between two distances from the camera, so that simple forms can stand in for far ones
import type { Object3D, Sphere } from 'three';
import type { Point } from '../../shared/geometry';

interface Entry {
  object: Object3D;
  bounds: Sphere;
  from: number;
  to: number;
}

export class DistanceSwitch {
  readonly #entries: Entry[] = [];
  /** Below 1 when the device is too slow */
  scale = 1;

  /** Metres from the camera to the edge of the bounds: shown from `from` on and closer than `to` */
  add(object: Object3D, bounds: Sphere | null, { from = 0, to = Infinity }: { from?: number; to?: number }) {
    if (bounds) this.#entries.push({ object, bounds, from, to });
  }

  update({ x, z }: Point): void {
    for (const { object, bounds, from, to } of this.#entries) {
      const away = Math.max(0, Math.hypot(bounds.center.x - x, bounds.center.z - z) - bounds.radius);
      const distance = away / this.scale;
      object.visible = distance >= from && distance < to;
    }
  }
}
