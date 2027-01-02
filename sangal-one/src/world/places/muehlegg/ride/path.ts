import { CubicBezierCurve3, Vector3 } from 'three';
import type { Position } from '../../../../shared/geometry';

/** How far the ends of the way keep their direction */
const STRAIGHT_M = 60;

/**
 * Way of the floor of the car: out of the valley station in the direction of the track, then through the hill and into
 * the upper station from behind.
 */
export function createRidePath(
  [from, mouth, to]: readonly [Position, Position, Position],
  arrival: readonly [x: number, z: number],
): CubicBezierCurve3 {
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const leaving = new Vector3(...mouth).sub(start).normalize();
  const rise = (end.y - start.y) / Math.hypot(end.x - start.x, end.z - start.z);
  const arriving = new Vector3(arrival[0], rise, arrival[1]).normalize();
  return new CubicBezierCurve3(
    start,
    start.clone().addScaledVector(leaving, STRAIGHT_M),
    end.clone().addScaledVector(arriving, -STRAIGHT_M),
    end,
  );
}
