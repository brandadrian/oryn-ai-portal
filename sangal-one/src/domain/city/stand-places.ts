// Where guest and seller stand at a small sales stand
import type { Point } from '../../shared/geometry';

/** Before and behind the counter, measured from the middle of the stand to its front */
const GUEST_FRONT_M = 1.75;
const SELLER_FRONT_M = -0.15;

export const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** `turn` is the direction of the front in radians, 0 looks to +z */
export function standPlaces(
  [x, z]: readonly [number, number],
  turn: number,
): Record<'guest' | 'seller', Point> {
  const front = (metres: number): Point => ({
    x: x + metres * Math.sin(turn),
    z: z + metres * Math.cos(turn),
  });
  return { guest: front(GUEST_FRONT_M), seller: front(SELLER_FRONT_M) };
}
