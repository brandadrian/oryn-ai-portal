// How a bather lies on the ground or in the water (FR-111 point 11)
import type { BathingPosture } from './walk-path';

/** How a whole figure is placed: its feet, the tilt to the front and the direction */
export interface BodyPlace {
  x: number;
  y: number;
  z: number;
  tilt: number;
  turn: number;
}

/** From the feet to the middle of somebody who lies */
const HALF_BODY_M = 0.84;
/** Height of the back over the ground, with the towel */
const BACK_M = 0.14;
/** How far the hips of a standing person go down to sit on the ground */
const TO_GROUND_M = 0.76;
/** So deep are the feet of somebody who stands in the water */
const CHEST_DEEP_M = 1.22;
const SHOULDER_M = 1.4;
/** Nearly flat, the shoulders just over the surface */
const SWIM_TILT = 1.3;
const SHOULDER_OVER_M = 0.03;

/** Who was hit gets up from the towel and runs away, in the water everybody stays as they are */
export function postureOf(person: {
  posture?: BathingPosture;
  waterLevel?: number;
  out?: unknown;
}): BathingPosture | null {
  return person.out && person.waterLevel === undefined ? null : (person.posture ?? null);
}

/** On a bench or a towel, makes no room for the player */
export const staysPut = (person: { sits?: boolean; posture?: BathingPosture }): boolean =>
  person.sits === true || person.posture === 'lies' || person.posture === 'lounges';

/**
 * `spot` is the middle of the person, `heading` the direction of view or of swimming; who lies has the
 * feet there. `ground` is the height of the ground or of the water.
 * `slope` is the angle by which the ground falls towards `heading`.
 */
export function placeBather(
  posture: BathingPosture,
  spot: { x: number; z: number },
  heading: number,
  ground: number,
  slope = 0,
): BodyPlace {
  const back = (metres: number) => ({
    x: spot.x - Math.sin(heading) * metres,
    z: spot.z - Math.cos(heading) * metres,
  });
  switch (posture) {
    case 'lies':
      return {
        ...back(-HALF_BODY_M),
        y: ground + BACK_M - HALF_BODY_M * Math.sin(slope),
        tilt: slope - Math.PI / 2,
        turn: heading,
      };
    case 'swims':
      return {
        ...back(SHOULDER_M * Math.sin(SWIM_TILT)),
        y: ground + SHOULDER_OVER_M - SHOULDER_M * Math.cos(SWIM_TILT),
        tilt: SWIM_TILT,
        turn: heading,
      };
    case 'floats':
      return { ...spot, y: ground - CHEST_DEEP_M, tilt: 0, turn: heading };
    case 'lounges':
      return { ...back(TO_GROUND_M * Math.sin(slope)), y: ground - TO_GROUND_M, tilt: slope, turn: heading };
  }
}
