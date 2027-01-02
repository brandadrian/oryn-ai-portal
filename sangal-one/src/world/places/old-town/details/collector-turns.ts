import { Matrix4 } from 'three';
import type { BodyCollector } from '../../../building-kit/body-collector';
import type { Position } from '../../../../shared/geometry';

/** Draws turned around the upright axis of the current place and then moved out, and returns afterwards. */
export function withinTurnedOut(bodies: BodyCollector, turn: number, out: number, draw: () => void): void {
  const former = bodies.origin.clone();
  bodies.origin
    .multiply(new Matrix4().makeRotationY(turn))
    .multiply(new Matrix4().makeTranslation(0, 0, out));
  draw();
  bodies.origin.copy(former);
}

/** Draws at another place of the city and returns to the former place afterwards. */
export function withinMoved(
  bodies: BodyCollector,
  at: Readonly<Position>,
  turn: number,
  scale: number,
  draw: () => void,
): void {
  const former = bodies.origin.clone();
  bodies.moveTo(at, turn, scale);
  draw();
  bodies.origin.copy(former);
}
