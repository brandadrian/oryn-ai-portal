/** A few people who stand together and face each other. */
export interface StandingGroup {
  at: readonly [number, number];
  count: number;
}

export interface StandingSpot {
  x: number;
  z: number;
  /** Direction of view as a turn about the upright axis, towards the middle of the group */
  heading: number;
}

const BASE_RADIUS = 0.4;
const RADIUS_PER_PERSON = 0.1;

/** Places on a ring around the middle of each group. */
export function standingSpots(groups: readonly StandingGroup[]): StandingSpot[] {
  return groups.flatMap(({ at: [x, z], count }) => {
    const radius = BASE_RADIUS + RADIUS_PER_PERSON * count;
    return Array.from({ length: count }, (_, i) => {
      const angle = (2 * Math.PI * i) / count;
      return {
        x: x + radius * Math.sin(angle),
        z: z + radius * Math.cos(angle),
        heading: angle + Math.PI,
      };
    });
  });
}
