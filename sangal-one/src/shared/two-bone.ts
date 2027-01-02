export interface LimbAngles {
  /** Turn of the upper bone. At 0 the limb hangs straight down, positive turns it backwards. */
  upper: number;
  /** Turn of the lower bone against the upper one. */
  lower: number;
}

/**
 * Angles of a limb with two bones, so that its end reaches a target.
 * `forward` and `up` are measured from the joint at the top. `bend` is 1 for knees and -1 for elbows.
 */
export function reachWithLimb(
  forward: number,
  up: number,
  [upperLength, lowerLength]: readonly [number, number],
  bend: 1 | -1,
): LimbAngles {
  const longest = (upperLength + lowerLength) * 0.999;
  const shortest = Math.abs(upperLength - lowerLength) * 1.001;
  const distance = Math.min(longest, Math.max(shortest, Math.hypot(forward, up)));
  const cosine = (opposite: number, left: number, right: number) =>
    Math.acos((left * left + right * right - opposite * opposite) / (2 * left * right));
  const toTarget = Math.atan2(-forward, -up);
  return {
    upper: toTarget - bend * cosine(lowerLength, upperLength, distance),
    lower: bend * (Math.PI - cosine(distance, upperLength, lowerLength)),
  };
}
