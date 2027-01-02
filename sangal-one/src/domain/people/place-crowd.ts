// Who is at a busy place and where: walkers, groups that talk and people on benches (FR-111)
import type { Random } from '../../shared/random';

export interface BusyPlace {
  x: number;
  z: number;
  radius: number;
  /** Share of the people that stand in groups and that sit */
  standing: number;
  sitting: number;
  /** Circles that stay empty, such as the way to a door */
  clear?: readonly { x: number; z: number; radius: number }[] | undefined;
  /** Benches with a fixed place; without them they are put up where there is room */
  benches?: readonly Bench[] | undefined;
  /** Share of the people that look into a shop window */
  looking?: number;
}

/** `turn` is the direction of view in degrees: 0 looks to +z, 90 to +x */
export interface Bench {
  x: number;
  z: number;
  turn: number;
  /** Another place draws it, only its people are added here */
  isBuilt?: boolean | undefined;
}

export interface Seated {
  x: number;
  z: number;
  /** Direction of view, 0 looks to +z */
  angle: number;
}

export interface CrowdPlan {
  /** One straight walk to and fro for every walker */
  walks: { x: number; z: number; u: number; v: number }[];
  standing: Seated[];
  sitting: Seated[];
  /** People close to a house who look at it */
  looking: Seated[];
  benches: Seated[];
}

/** May somebody be here? Not in a house, a tree or a stand, and never on a street. */
export type IsFree = (x: number, z: number) => boolean;

export interface Ground {
  isFree: IsFree;
  /** Is there a house? */
  isBuilt: IsFree;
}

const TRIES_PER_THING = 300;
const SHORTEST_WALK_M = 8;
const LONGEST_WALK_M = 24;
const CHECK_STEP_M = 0.5;
const LARGEST_GROUP = 4;
const GROUP_RADIUS_M = 0.6;
/** Places of the two seats beside the middle of a bench */
const SEAT_M = 0.4;
/** Room that a group or a bench keeps to the next one */
const APART_M = 2;
/** How close somebody stands to a shop window, in metres, and how far to the side there is still wall */
const WINDOW_M = 1.5;
const WINDOW_TURN = 0.5;
const DIRECTIONS = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);

/** The people a place still needs of each kind; `there` are the walkers that pass it anyway. */
export function crowdOf(
  place: Pick<BusyPlace, 'standing' | 'sitting' | 'looking'>,
  total: number,
  there: number,
): { walking: number; standing: number; sitting: number; looking: number } {
  const standing = Math.round(total * place.standing);
  const sitting = Math.round(total * place.sitting);
  const looking = Math.round(total * (place.looking ?? 0));
  const walking = Math.max(0, total - standing - sitting - looking - Math.round(there));
  return { walking, standing, sitting, looking };
}

export const isInClearing = ({ clear = [] }: Pick<BusyPlace, 'clear'>, x: number, z: number): boolean =>
  clear.some((circle) => Math.hypot(x - circle.x, z - circle.z) < circle.radius);

export function planCrowd(
  place: BusyPlace,
  count: ReturnType<typeof crowdOf>,
  ground: Ground,
  random: Random,
): CrowdPlan {
  const isFree: IsFree = (x, z) => !isInClearing(place, x, z) && ground.isFree(x, z);
  const plan: CrowdPlan = { walks: [], standing: [], sitting: [], looking: [], benches: [] };
  const taken: { x: number; z: number }[] = [];
  const spot = () => {
    const away = Math.sqrt(random()) * place.radius;
    const angle = random() * 2 * Math.PI;
    return { x: place.x + Math.sin(angle) * away, z: place.z + Math.cos(angle) * away };
  };
  const isOpen = ({ x, z }: { x: number; z: number }) =>
    isFree(x, z) && taken.every((other) => Math.hypot(other.x - x, other.z - z) > APART_M);
  const find = <Found>(attempt: () => Found | null): Found | null => {
    for (let i = 0; i < TRIES_PER_THING; i++) {
      const found = attempt();
      if (found) return found;
    }
    return null;
  };

  const lookAtWindows = () => {
    while (plan.looking.length < count.looking) {
      const looker = find(() => atWindow(spot(), isOpen, ground.isBuilt));
      if (!looker) break;
      taken.push(looker);
      plan.looking.push(looker);
    }
  };

  if (place.benches) taken.push(...seatOnFixedBenches(place.benches, count.sitting, plan));
  while (!place.benches && plan.sitting.length < count.sitting) {
    const bench = find(() => benchAt(spot(), random() * 2 * Math.PI, isOpen, isFree));
    if (!bench) break;
    taken.push(bench);
    plan.benches.push(bench);
    for (const side of [-1, 1]) {
      if (plan.sitting.length >= count.sitting) break;
      plan.sitting.push(seatOf(bench, side));
    }
  }
  while (plan.standing.length < count.standing) {
    const left = count.standing - plan.standing.length;
    const size = Math.min(left, 2 + Math.floor(random() * (LARGEST_GROUP - 1)));
    const group = find(() => groupAt(spot(), size, random() * 2 * Math.PI, isOpen));
    if (!group) break;
    taken.push(group.middle);
    plan.standing.push(...group.members);
  }
  lookAtWindows();
  while (plan.walks.length < count.walking) {
    const walk = find(() => walkFrom(spot(), random, isFree));
    if (!walk) break;
    plan.walks.push(walk);
  }
  return plan;
}

/** Fills the seats of the benches with a fixed place, returns all benches */
function seatOnFixedBenches(fixed: readonly Bench[], sitting: number, plan: CrowdPlan): Seated[] {
  const benches = fixed.map(fixedBench);
  plan.benches.push(...benches.filter((_, index) => !fixed[index]?.isBuilt));
  plan.sitting.push(...seatsInTurn(benches).slice(0, sitting));
  return benches;
}

const fixedBench = ({ x, z, turn }: Bench): Seated => ({ x, z, angle: (turn * Math.PI) / 180 });

const seatOf = ({ x, z, angle }: Seated, side: number): Seated => ({
  x: x + Math.cos(angle) * side * SEAT_M,
  z: z - Math.sin(angle) * side * SEAT_M,
  angle,
});

/** One seat on every bench before the second ones. The last bench always stays empty. */
function seatsInTurn(benches: readonly Seated[]): Seated[] {
  const used = benches.slice(0, -1);
  return [-1, 1].flatMap((side) => used.map((bench) => seatOf(bench, side)));
}

/** Somebody a step away from a house who looks straight at it */
function atWindow(
  spot: { x: number; z: number },
  isOpen: (spot: { x: number; z: number }) => boolean,
  isBuilt: IsFree,
): Seated | null {
  const isWall = (angle: number) =>
    isBuilt(spot.x + Math.sin(angle) * WINDOW_M, spot.z + Math.cos(angle) * WINDOW_M);
  // The wall must be there to both sides too, so that nobody looks at a corner or askew
  const angle = DIRECTIONS.find((straight) =>
    [straight, straight - WINDOW_TURN, straight + WINDOW_TURN].every(isWall),
  );
  return angle !== undefined && isOpen(spot) ? { ...spot, angle } : null;
}

/** A bench with room for its two seats and the legs in front of them */
function benchAt(
  { x, z }: { x: number; z: number },
  angle: number,
  isOpen: (spot: { x: number; z: number }) => boolean,
  isFree: IsFree,
): Seated | null {
  const [frontX, frontZ] = [Math.sin(angle), Math.cos(angle)];
  const hasRoom = [-0.8, 0, 0.8].every((along) =>
    [-0.3, 0.7].every((ahead) =>
      isFree(x + frontZ * along + frontX * ahead, z - frontX * along + frontZ * ahead),
    ),
  );
  return hasRoom && isOpen({ x, z }) ? { x, z, angle } : null;
}

/** People on a small circle who look at each other */
function groupAt(
  middle: { x: number; z: number },
  size: number,
  turn: number,
  isOpen: (spot: { x: number; z: number }) => boolean,
): { middle: { x: number; z: number }; members: Seated[] } | null {
  const members = Array.from({ length: size }, (_, i) => {
    const angle = turn + (i * 2 * Math.PI) / Math.max(2, size);
    return {
      x: middle.x - Math.sin(angle) * GROUP_RADIUS_M,
      z: middle.z - Math.cos(angle) * GROUP_RADIUS_M,
      angle,
    };
  });
  return isOpen(middle) && members.every(isOpen) ? { middle, members } : null;
}

function walkFrom(
  { x, z }: { x: number; z: number },
  random: Random,
  isFree: IsFree,
): CrowdPlan['walks'][number] | null {
  const angle = random() * 2 * Math.PI;
  const length = SHORTEST_WALK_M + random() * (LONGEST_WALK_M - SHORTEST_WALK_M);
  const [dx, dz] = [Math.sin(angle), Math.cos(angle)];
  for (let along = 0; along <= length; along += CHECK_STEP_M)
    if (!isFree(x + dx * along, z + dz * along)) return null;
  return { x, z, u: x + dx * length, v: z + dz * length };
}

interface FixedWalk {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  count: number;
}

const SAMPLES = 100;

/** How many of the fixed walkers are within the radius of a place on average */
export function passingBy(
  groups: readonly FixedWalk[],
  place: Pick<BusyPlace, 'x' | 'z' | 'radius'>,
): number {
  let there = 0;
  for (const { fromX, fromZ, toX, toZ, count } of groups) {
    let inside = 0;
    for (let i = 0; i <= SAMPLES; i++) {
      const x = fromX + ((toX - fromX) * i) / SAMPLES;
      const z = fromZ + ((toZ - fromZ) * i) / SAMPLES;
      if (Math.hypot(x - place.x, z - place.z) < place.radius) inside++;
    }
    there += (count * inside) / (SAMPLES + 1);
  }
  return there;
}

/** People at a place by quality level, from the numbers on a PC and on a phone */
export function numberAt({ pc, phone }: { pc: number; phone: number }, level: string): number {
  if (level === 'gut') return pc;
  return level === 'niedrig' ? phone : Math.round((pc + phone) / 2);
}
