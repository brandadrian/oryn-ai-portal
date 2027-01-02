// Shows the tables of the restaurants outside and seats guests there when the player comes near (FR-128)
import type { Object3D, Scene } from 'three';
import type { BeerGardenContent, BeerGardensContent } from '../../content/schemas/beer-gardens';
import { planGarden, servedGuests, type Guest, type ServedTable } from '../../domain/people/beer-garden';
import { createRandom } from '../../shared/random';
import type { Spot } from '../../world/city/furniture/beer-garden';
import { createSeatedGlass } from '../../world/people/bench';
import type { CityPasser } from './passers';

/** A garden is shown up to this distance */
const SHOW_M = 120;
/** Seats of other terraces are filled from this distance on, their people are not seen from farther away */
const FILL_M = 70;
const FIRST_SEED = 12824;
const SERVED_SEED = 12900;

export interface GardenWorld {
  player: () => { x: number; z: number };
  groundAt: (x: number, z: number) => number;
  /** Tables that other places have drawn so far. Tables of a district come when it is loaded */
  servedTables: () => readonly ServedTable[];
  furniture: { group: Object3D; show: (tables: readonly Spot[], drinks: readonly Spot[]) => void };
}

interface Garden {
  content: BeerGardenContent;
  tables: readonly Spot[];
  guests: readonly Guest[];
  drinks: readonly Spot[];
  isSeated: boolean;
}

export class BeerGardens {
  readonly #gardens: Garden[];
  /** Other tables that had their turn */
  readonly #served = new Set<ServedTable>();
  #shown = '';

  constructor(
    scene: Scene,
    private readonly settings: BeerGardensContent & { level: string },
    private readonly world: GardenWorld,
    private readonly spawn: (guest: Guest, random: () => number) => CityPasser,
  ) {
    scene.add(world.furniture.group);
    this.#gardens = settings.gardens.map((content, i) => this.#plan(content, createRandom(FIRST_SEED + i)));
  }

  /** At most one garden and one other table get their guests per call, so that no picture takes long */
  update(): void {
    const me = this.world.player();
    const isWithin = (x: number, z: number, distance: number) => Math.hypot(x - me.x, z - me.z) < distance;
    const near = this.#gardens.filter(({ content: { at } }) => isWithin(...at, SHOW_M));
    this.#show(near);
    const next = near.find(({ isSeated }) => !isSeated);
    if (next) {
      next.isSeated = true;
      this.#seat(next.guests, createRandom(FIRST_SEED + this.#gardens.indexOf(next)));
    }
    this.#serveOne((x, z) => isWithin(x, z, FILL_M));
  }

  #plan(content: BeerGardenContent, random: () => number): Garden {
    const { taken, level } = this.settings;
    const onGround = ({ x, z, angle }: Omit<Spot, 'y'>): Spot => ({
      x,
      z,
      angle,
      y: this.world.groundAt(x, z),
    });
    const tables = planGarden(content, taken, level, random);
    const guests = tables.flatMap((table) => table.guests);
    const drinks = guests.filter(({ holdsGlass }) => !holdsGlass).map(onGround);
    return { content, tables: tables.map(onGround), guests, drinks, isSeated: false };
  }

  #show(near: readonly Garden[]): void {
    const names = near.map(({ content }) => content.name).join();
    if (names === this.#shown) return;
    this.#shown = names;
    this.world.furniture.show(
      near.flatMap(({ tables }) => tables),
      near.flatMap(({ drinks }) => drinks),
    );
  }

  #serveOne(isNear: (x: number, z: number) => boolean): void {
    const { taken, level } = this.settings;
    const table = this.world
      .servedTables()
      .find((table) => !this.#served.has(table) && isNear(table.x, table.z));
    if (!table) return;
    const number = this.#served.size;
    this.#served.add(table);
    const random = createRandom(SERVED_SEED + number);
    this.#seat(servedGuests(table, number, taken, level, random), random);
  }

  #seat(guests: readonly Guest[], random: () => number): void {
    for (const [number, guest] of guests.entries()) {
      const person = this.spawn(guest, random);
      person.sits = true;
      if (!guest.holdsGlass) continue;
      person.holdsGlass = true;
      person.group.add(createSeatedGlass(number));
    }
  }
}
