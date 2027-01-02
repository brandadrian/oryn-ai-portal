// Fills the busy places when the player comes near: the ground there is known only then
import type { Scene } from 'three';
import {
  crowdOf,
  numberAt,
  passingBy,
  planCrowd,
  type BusyPlace,
  type Ground,
  type Seated,
} from '../../domain/people/place-crowd';
import { planPond, type PondGround, type PondPlace, type Resting } from '../../domain/people/pond-crowd';
import { createRandom } from '../../shared/random';
import { createBench, createGlass } from '../../world/people/bench';
import type { PasserShapes } from '../../world/people/passer-shapes';
import { createTowels, type Towel } from '../../world/people/towels';
import { spawnPasser, type CityPasser } from './passers';

/** A place is filled and its benches are shown up to this distance */
const FILL_M = 120;
const FIRST_SEED = 4100;
/** Standing people need a path to have a direction of view */
const NO_STEP_M = 0.001;
/** Bathers are also seen from the other side of the pond */
const POND_VIEW_M = 90;
const SWIM_SPEED = 0.55;
const TOWEL_LIFT_M = 0.05;
const HALF_TOWEL_M = 0.9;

export type Place = BusyPlace & { pc: number; phone: number; glass?: boolean } & Partial<
    Pick<PondPlace, 'bathing'>
  >;

/** What is shown and hidden together with a place */
interface Furniture {
  visible: boolean;
}
type Path = Parameters<typeof spawnPasser>[3];

export interface PlaceWorld {
  player: () => { x: number; z: number };
  /** The surroundings of the place are loaded */
  isKnown: (place: Place) => boolean;
  groundAround: (place: Place) => Ground;
  groundAt: (x: number, z: number) => number;
  /** The water and the lawn of a pond, null where there is no water */
  pondAt: (place: Place) => (PondGround & { level: number }) | null;
}

interface Settings {
  places: readonly Place[];
  passerGroups: Parameters<typeof passingBy>[0];
  level: string;
}

export class PlaceCrowds {
  #benches = new Map<Place, Furniture[]>();

  constructor(
    private readonly scene: Scene,
    private readonly shapes: PasserShapes,
    private readonly people: CityPasser[],
    private readonly settings: Settings,
    private readonly world: PlaceWorld,
  ) {}

  /** One place per call at most, so that no picture takes long */
  update(): void {
    const me = this.world.player();
    const away = (place: Place) => Math.hypot(place.x - me.x, place.z - me.z);
    const isNear = (place: Place) => away(place) < FILL_M;
    for (const [place, benches] of this.#benches) for (const bench of benches) bench.visible = isNear(place);
    const [next] = this.settings.places
      .filter((place) => !this.#benches.has(place) && isNear(place) && this.world.isKnown(place))
      .sort((first, second) => away(first) - away(second));
    if (next) this.#fill(next);
  }

  #fill(place: Place): void {
    const { places, passerGroups, level } = this.settings;
    const random = createRandom(FIRST_SEED + places.indexOf(place));
    const total = numberAt(place, level);
    const pond = place.bathing && this.world.pondAt(place);
    const bathers = pond ? this.#bathe(place as PondPlace, total, pond, random) : null;
    const count = crowdOf(place, total, passingBy(passerGroups, place) + (bathers?.number ?? 0));
    const plan = planCrowd(place, count, this.world.groundAround(place), random);
    // At a pond every other one walks around in bathing clothes
    for (const [number, walk] of plan.walks.entries())
      this.#add({ ...walk, bathes: !!pond && number % 2 === 0 }, random);
    for (const [number, spot] of plan.standing.entries()) {
      const person = this.#stand(spot, random);
      if (!place.glass) continue;
      person.holdsGlass = true;
      person.group.add(createGlass(number));
    }
    for (const spot of plan.looking) this.#stand(spot, random);
    for (const spot of plan.sitting) this.#stand(spot, random).sits = true;
    this.#benches.set(place, [
      ...plan.benches.map((spot) => this.#bench(spot)),
      ...(bathers ? [bathers.towels] : []),
    ]);
  }

  /** The people in the water and on the towels of a pond */
  #bathe(place: PondPlace, total: number, pond: PondGround & { level: number }, random: () => number) {
    const plan = planPond(place, total, pond, random);
    const look = { bathes: true, isLow: true };
    const inWater = { waterLevel: pond.level, showDistance: POND_VIEW_M };
    for (const swim of plan.swims)
      Object.assign(this.#add({ ...swim, ...look }, random), inWater, {
        posture: 'swims',
        speed: SWIM_SPEED,
      });
    for (const spot of plan.floating)
      Object.assign(this.#stand(spot, random, look), inWater, { posture: 'floats' });
    const towels = plan.resting.map((spot) => this.#rest(spot, random, look));
    const lying = createTowels(towels);
    this.scene.add(lying);
    return { towels: lying, number: plan.swims.length + plan.floating.length + plan.resting.length };
  }

  /** Somebody on a towel, which lies on the ground as it falls */
  #rest(spot: Resting, random: () => number, look: Partial<Path>): Towel {
    const { x, z, angle, posture } = spot;
    const [dx, dz] = [Math.sin(angle) * HALF_TOWEL_M, Math.cos(angle) * HALF_TOWEL_M];
    const fall = this.world.groundAt(x - dx, z - dz) - this.world.groundAt(x + dx, z + dz);
    const slope = Math.atan2(fall, 2 * HALF_TOWEL_M);
    Object.assign(this.#stand(spot, random, look), { posture, slope, showDistance: POND_VIEW_M });
    return { x, y: this.world.groundAt(x, z) + TOWEL_LIFT_M, z, angle, slope };
  }

  #add(path: Path, random: () => number): CityPasser {
    const person = spawnPasser(this.shapes, this.scene, this.people, path, random);
    person.group.visible = false;
    person.isPlaced = true;
    return person;
  }

  #stand({ x, z, angle }: Seated, random: () => number, look: Partial<Path> = {}): CityPasser {
    const path = { x, z, u: x + Math.sin(angle) * NO_STEP_M, v: z + Math.cos(angle) * NO_STEP_M, ...look };
    return Object.assign(this.#add(path, random), { offset: 0, speed: 0 });
  }

  #bench({ x, z, angle }: Seated): ReturnType<typeof createBench> {
    const bench = createBench();
    bench.position.set(x, this.world.groundAt(x, z), z);
    bench.rotation.y = angle;
    this.scene.add(bench);
    return bench;
  }
}
