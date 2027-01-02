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
/** The rays beside the nearest one, which find the run of the wall */
const FEELERS = 4;
const FEEL_M = 0.3;
const GAP_M = 0.06;
const BEHIND_M = 0.35;
const FRONT_M = 0.6;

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

/** Unit vector along the wall that a ray meets: a line through where the rays beside it end */
function along(place: Place, [dx, dz]: Place, far: number, isHouse: IsHouse): [number, number] {
  const [x, z] = place;
  let [count, asides, depths, squares, products] = [0, 0, 0, 0, 0];
  for (let i = -FEELERS; i <= FEELERS; i++) {
    const aside = i * FEEL_M;
    const deep = depth([x + dz * aside, z - dx * aside], [dx, dz], isHouse);
    // Rays past a corner end somewhere else and do not count
    if (Math.abs(deep - far) > Math.abs(aside) * 0.6 + 0.3) continue;
    count++;
    asides += aside;
    depths += deep;
    squares += aside * aside;
    products += aside * deep;
  }
  const spread = count * squares - asides * asides;
  const slope = spread > 0 ? (count * products - asides * depths) / spread : 0;
  return towards([0, 0], [dz + dx * slope, -dx + dz * slope]);
}

/** How far the house sticks out in front of the line through `at` along `tangent` */
function bulge(at: Place, [tx, tz]: Place, [nx, nz]: Place, width: number, isHouse: IsHouse): number {
  let most = 0;
  for (let aside = -width / 2; aside <= width / 2; aside += STEP_M) {
    const from: Place = [at[0] + tx * aside + nx * FRONT_M, at[1] + tz * aside + nz * FRONT_M];
    most = Math.max(most, FRONT_M - depth(from, [-nx, -nz], isHouse));
  }
  return most;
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
      isHouse(x + tx * (shift + end) - nx * BEHIND_M, z + tz * (shift + end) - nz * BEHIND_M),
    );
  // Near a corner the sign slides along the wall until both ends rest on it
  let shift = 0;
  for (let i = 1; !fits(shift) && i <= width / STEP_M + 1; i++) {
    shift = [i, -i].map((step) => step * STEP_M).find(fits) ?? shift;
  }
  const on: Place = [x + tx * shift, z + tz * shift];
  const gap = bulge(on, [tx, tz], [nx, nz], width, isHouse) + GAP_M;
  return { at: [on[0] + nx * gap, on[1] + nz * gap], facing: [nx, nz] };
}
