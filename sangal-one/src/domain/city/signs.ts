// Directions for signs: which way a board points and on which wall a name plate hangs
export type Place = readonly [x: number, z: number];

/** Unit vector from one place to another */
export function towards([x, z]: Place, [toX, toZ]: Place): [number, number] {
  const length = Math.hypot(toX - x, toZ - z) || 1;
  return [(toX - x) / length, (toZ - z) / length];
}

const REACH_M = 12;
const STEP_M = 0.1;
const DIRECTIONS = 32;

export interface Wall {
  /** Place just in front of the wall */
  at: [number, number];
  /** Unit vector away from the wall */
  facing: [number, number];
}

/** The nearest wall around a place, null if no house is close enough */
export function nearestWall([x, z]: Place, isHouse: (x: number, z: number) => boolean): Wall | null {
  for (let distance = STEP_M; distance <= REACH_M; distance += STEP_M)
    for (let i = 0; i < DIRECTIONS; i++) {
      const angle = (i / DIRECTIONS) * Math.PI * 2;
      const [dx, dz] = [Math.sin(angle), Math.cos(angle)];
      if (isHouse(x + dx * distance, z + dz * distance)) {
        const front = distance - STEP_M - 0.05;
        return { at: [x + dx * front, z + dz * front], facing: [-dx, -dz] };
      }
    }
  return null;
}
