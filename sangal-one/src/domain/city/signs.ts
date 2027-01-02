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
const FEEL_M = 0.4;
const GAP_M = 0.05;

type IsHouse = (x: number, z: number) => boolean;

export interface Wall {
  /** Place just in front of the wall */
  at: [number, number];
  /** Unit vector away from the wall */
  facing: [number, number];
}

/** Distance along a ray to the first house, Infinity if none is within reach */
function depth([x, z]: Place, [dx, dz]: Place, isHouse: IsHouse): number {
  for (let far = STEP_M; far <= REACH_M; far += STEP_M) {
    if (!isHouse(x + dx * far, z + dz * far)) continue;
    let [near, hit] = [far - STEP_M, far];
    for (let i = 0; i < 5; i++) {
      const middle = (near + hit) / 2;
      if (isHouse(x + dx * middle, z + dz * middle)) hit = middle;
      else near = middle;
    }
    return hit;
  }
  return Infinity;
}

/** The ray that meets a house first */
function nearestRay(place: Place, isHouse: IsHouse): { way: Place; far: number } {
  let best: { way: Place; far: number } = { way: [0, 1], far: Infinity };
  for (let i = 0; i < DIRECTIONS; i++) {
    const angle = (i / DIRECTIONS) * Math.PI * 2;
    const way: Place = [Math.sin(angle), Math.cos(angle)];
    const far = depth(place, way, isHouse);
    if (far < best.far) best = { way, far };
  }
  return best;
}

/** Unit vector along the wall that a ray meets, felt out with two rays beside it */
function along(place: Place, [dx, dz]: Place, far: number, isHouse: IsHouse): [number, number] {
  const [x, z] = place;
  const hits: Place[] = [-FEEL_M, 0, FEEL_M].map((aside) => {
    const from: Place = [x + dz * aside, z - dx * aside];
    const deep = aside ? depth(from, [dx, dz], isHouse) : far;
    return [from[0] + dx * deep, from[1] + dz * deep];
  });
  const [left, middle, right] = hits as [Place, Place, Place];
  // At a corner one of the side rays misses the wall, then the other one counts
  for (const [from, to] of [
    [left, right],
    [middle, right],
    [left, middle],
  ] as const) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (length < 3 * FEEL_M) return towards(from, to);
  }
  return [dz, -dx];
}

/** The nearest wall around a place with room for a sign this wide, null if no house is close enough */
export function nearestWall(place: Place, isHouse: IsHouse, width = 0): Wall | null {
  const { way, far } = nearestRay(place, isHouse);
  if (far === Infinity) return null;
  const [tx, tz] = along(place, way, far, isHouse);
  // The normal looks back to the place the ray came from
  const side = way[0] * -tz + way[1] * tx < 0 ? 1 : -1;
  const [nx, nz] = [-tz * side, tx * side];
  const [x, z] = [place[0] + way[0] * far, place[1] + way[1] * far];
  const fits = (shift: number): boolean =>
    [-width / 2, width / 2].every((end) =>
      isHouse(x + tx * (shift + end) - nx * STEP_M * 2, z + tz * (shift + end) - nz * STEP_M * 2),
    );
  // Near a corner the sign slides along the wall until both ends rest on it
  let shift = 0;
  for (let i = 1; !fits(shift) && i <= width / STEP_M + 1; i++) {
    shift = [i, -i].map((step) => step * STEP_M).find(fits) ?? shift;
  }
  return { at: [x + tx * shift + nx * GAP_M, z + tz * shift + nz * GAP_M], facing: [nx, nz] };
}
