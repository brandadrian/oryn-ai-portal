/** Deflection from -1 to 1, to the right and down. */
export type Deflection = readonly [right: number, down: number];

export const CENTRE: Deflection = [0, 0];

/** Smaller movements of the thumb do not count */
const DEAD_ZONE = 0.14;
/** From here on the stick works like a pressed key while driving */
const KEY_LIMIT = 0.32;

/** Where the thumb holds the stick, at most at its edge. */
export function deflectionAt(
  pointer: { x: number; y: number },
  stick: { left: number; top: number; radius: number },
): Deflection {
  const right = (pointer.x - stick.left - stick.radius) / stick.radius;
  const down = (pointer.y - stick.top - stick.radius) / stick.radius;
  const length = Math.hypot(right, down);
  return length > 1 ? [right / length, down / length] : [right, down];
}

/** The direction to walk in, none for very small movements. */
export const walkingDirection = (deflection: Deflection): Deflection =>
  Math.hypot(...deflection) > DEAD_ZONE ? deflection : CENTRE;

/** At the edge the figure runs. It walks again only when the thumb is clearly further in, so it does not flicker. */
const RUN = { from: 0.97, until: 0.8 };

export const isRunning = (deflection: Deflection, ranBefore: boolean): boolean =>
  Math.hypot(...deflection) >= (ranBefore ? RUN.until : RUN.from);

/** The keys that steer a vehicle, each with whether the stick holds it. */
export const steeringKeys = ([right, down]: Deflection): readonly (readonly [
  code: string,
  isDown: boolean,
])[] => [
  ['KeyW', down < -KEY_LIMIT],
  ['KeyS', down > KEY_LIMIT],
  ['KeyA', right < -KEY_LIMIT],
  ['KeyD', right > KEY_LIMIT],
];
