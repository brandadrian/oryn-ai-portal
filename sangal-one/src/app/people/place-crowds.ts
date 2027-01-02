// Fills the busy places when the player comes near: the ground there is known only then
import type { Scene } from 'three';
import {
  crowdOf,
  numberAt,
  passingBy,
  planCrowd,
  type BusyPlace,
  type CrowdPlan,
  type Seated,
} from '../../domain/people/place-crowd';
import { createRandom } from '../../shared/random';
import { createBench, createGlass } from '../../world/people/bench';
import { createSuitcase } from '../../world/people/suitcase';
import type { WaitingGroup } from '../../world/places/station/waiting-groups';
import type { PasserShapes } from '../../world/people/passer-shapes';
import { spawnPasser, type CityPasser } from './passers';

/** A place is filled and its benches are shown up to this distance */
const FILL_M = 120;
const FIRST_SEED = 4100;
const WAITING_SEED = 4300;
/** Standing people need a path to have a direction of view */
const NO_STEP_M = 0.001;

export type Place = BusyPlace & { pc: number; phone: number; glass?: boolean };

export interface PlaceWorld {
  player: () => { x: number; z: number };
  /** The surroundings of the place are loaded */
  isKnown: (place: Place) => boolean;
  isFreeAround: (place: Place) => (x: number, z: number) => boolean;
  groundAt: (x: number, z: number) => number;
}

interface Settings {
  places: readonly Place[];
  /** People on the platforms, they stay where they are */
  waiting: readonly WaitingGroup[];
  passerGroups: Parameters<typeof passingBy>[0];
  level: string;
}

export class PlaceCrowds {
  readonly #arrived = new Set<WaitingGroup>();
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
    const isNear = (place: { x: number; z: number }) => Math.hypot(place.x - me.x, place.z - me.z) < FILL_M;
    for (const [place, benches] of this.#benches) for (const bench of benches) bench.visible = isNear(place);
    const next = this.settings.places.find(
      (place) => !this.#benches.has(place) && isNear(place) && this.world.isKnown(place),
    );
    if (next) {
      this.#fill(next);
      return;
    }
    const group = this.settings.waiting.find((each) => !this.#arrived.has(each) && isNear(each));
    if (group) this.#wait(group);
  }

  #wait(group: WaitingGroup): void {
    this.#arrived.add(group);
    const { waiting, level } = this.settings;
    const random = createRandom(WAITING_SEED + waiting.indexOf(group));
    for (const [number, spot] of group.people(numberAt(group, level)).entries()) {
      const person = this.#stand(spot, random);
      person.sits = spot.sits;
      if (spot.hasSuitcase) person.group.add(createSuitcase(number));
    }
  }

  #fill(place: Place): void {
    const { places, passerGroups, level } = this.settings;
    const random = createRandom(FIRST_SEED + places.indexOf(place));
    const count = crowdOf(place, numberAt(place, level), passingBy(passerGroups, place));
    const plan = planCrowd(place, count, this.world.isFreeAround(place), random);
    for (const walk of plan.walks) this.#add(walk, random);
    for (const [number, spot] of plan.standing.entries()) {
      const person = this.#stand(spot, random);
      if (!place.glass) continue;
      person.holdsGlass = true;
      person.group.add(createGlass(number));
    }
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
