// Fills the busy places when the player comes near: the ground there is known only then
import type { Scene } from 'three';
import {
  crowdOf,
  numberAt,
  passingBy,
  planCrowd,
  type BusyPlace,
  type CrowdPlan,
  type Ground,
  type Seated,
} from '../../domain/people/place-crowd';
import { createRandom } from '../../shared/random';
import { createBench, createGlass } from '../../world/people/bench';
import type { PasserShapes } from '../../world/people/passer-shapes';
import { spawnPasser, type CityPasser } from './passers';

/** A place is filled and its benches are shown up to this distance */
const FILL_M = 120;
const FIRST_SEED = 4100;
/** Standing people need a path to have a direction of view */
const NO_STEP_M = 0.001;

export type Place = BusyPlace & { pc: number; phone: number; glass?: boolean };

export interface PlaceWorld {
  player: () => { x: number; z: number };
  /** The surroundings of the place are loaded */
  isKnown: (place: Place) => boolean;
  groundAround: (place: Place) => Ground;
  groundAt: (x: number, z: number) => number;
}

interface Settings {
  places: readonly Place[];
  passerGroups: Parameters<typeof passingBy>[0];
  level: string;
}

export class PlaceCrowds {
  #benches = new Map<Place, ReturnType<typeof createBench>[]>();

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
    const count = crowdOf(place, numberAt(place, level), passingBy(passerGroups, place));
    const plan = planCrowd(place, count, this.world.groundAround(place), random);
    for (const walk of plan.walks) this.#add(walk, random);
    for (const [number, spot] of plan.standing.entries()) {
      const person = this.#stand(spot, random);
      if (!place.glass) continue;
      person.holdsGlass = true;
      person.group.add(createGlass(number));
    }
    for (const spot of plan.looking) this.#stand(spot, random);
    for (const spot of plan.sitting) this.#stand(spot, random).sits = true;
    this.#benches.set(
      place,
      plan.benches.map((spot) => this.#bench(spot)),
    );
  }

  #add(path: CrowdPlan['walks'][number], random: () => number): CityPasser {
    const person = spawnPasser(this.shapes, this.scene, this.people, path, random);
    person.group.visible = false;
    person.isPlaced = true;
    return person;
  }

  #stand({ x, z, angle }: Seated, random: () => number): CityPasser {
    const path = { x, z, u: x + Math.sin(angle) * NO_STEP_M, v: z + Math.cos(angle) * NO_STEP_M };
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
