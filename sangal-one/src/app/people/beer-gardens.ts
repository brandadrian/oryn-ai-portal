// Builds the tables of a restaurant outside and seats its guests when the player comes near (FR-128)
import type { Mesh, Scene } from 'three';
import type { BeerGardenContent } from '../../content/schemas/beer-gardens';
import { planGarden, seatsOf, type GardenTable } from '../../domain/people/beer-garden';
import { createRandom } from '../../shared/random';
import type { TableSet } from '../../world/city/furniture/beer-garden';
import { createSeatedGlass } from '../../world/people/bench';
import type { PasserShapes } from '../../world/people/passer-shapes';
import { spawnStill, type CityPasser } from './passers';

/** A garden is built and shown up to this distance */
const SHOW_M = 120;
const FIRST_SEED = 12824;

export interface GardenWorld {
  player: () => { x: number; z: number };
  groundAt: (x: number, z: number) => number;
  draw: (tables: readonly TableSet[], garden: BeerGardenContent) => Mesh;
}

export class BeerGardens {
  readonly #built = new Map<BeerGardenContent, Mesh>();

  constructor(
    private readonly scene: Scene,
    private readonly shapes: PasserShapes,
    private readonly people: CityPasser[],
    private readonly settings: { gardens: readonly BeerGardenContent[]; level: string },
    private readonly world: GardenWorld,
  ) {}

  /** One garden per call at most, so that no picture takes long */
  update(): void {
    const me = this.world.player();
    const isNear = ({ at: [x, z] }: BeerGardenContent) => Math.hypot(x - me.x, z - me.z) < SHOW_M;
    for (const [garden, mesh] of this.#built) mesh.visible = isNear(garden);
    const next = this.settings.gardens.find((garden) => !this.#built.has(garden) && isNear(garden));
    if (next) this.#build(next);
  }

  #build(garden: BeerGardenContent): void {
    const { gardens, level } = this.settings;
    const random = createRandom(FIRST_SEED + gardens.indexOf(garden));
    const tables = planGarden(garden, level, random);
    const mesh = this.world.draw(
      tables.map((table) => this.#setOf(table)),
      garden,
    );
    this.scene.add(mesh);
    this.#built.set(garden, mesh);
    for (const [number, guest] of tables.flatMap(({ guests }) => guests).entries()) {
      const person = spawnStill(this.shapes, this.scene, this.people, guest, random);
      person.sits = true;
      if (!guest.holdsGlass) continue;
      person.holdsGlass = true;
      person.group.add(createSeatedGlass(number));
    }
  }

  #setOf(table: GardenTable): TableSet {
    return {
      ...table,
      y: this.world.groundAt(table.x, table.z),
      seats: seatsOf(table),
      drinkers: table.guests.filter(({ holdsGlass }) => !holdsGlass),
    };
  }
}
