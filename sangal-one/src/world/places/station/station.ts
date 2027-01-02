import { Group, InstancedMesh, LOD, Object3D, type BufferGeometry } from 'three';
import type { StationContent, StationPart } from '../../../content/schemas/station';
import { createRandomFor } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { drawAnnex } from './annex';
import { drawArrivalHall } from './arrival-hall';
import { drawBuses, type StandingBus } from './buses';
import { drawCollege } from './college';
import { groundFields, prepareGround, type GroundOfCity } from './ground';
import { drawMainBuilding } from './main-building';
import { drawOverhead } from './overhead';
import { drawPlatforms } from './platforms';
import { drawPostOffice } from './post-office';
import { addRods } from './rod-mesh';
import { drawRoundhouse } from './roundhouse';
import { drawSquare } from './square';
import { drawSquareHouses } from './square-houses';
import type { DrawStationPart, StationLook } from './station-look';
import { createStationMaterials } from './station-materials';
import { StationSite, type StationTile } from './station-site';
import { drawTownHall } from './town-hall';
import { TrackGrid } from './track-grid';
import { drawTrains, type StandingCar } from './trains';

/** The trains are drawn apart, as their models take the place of the plain ones */
const PARTS: Record<Exclude<StationPart, 'trains'>, DrawStationPart> = {
  mainBuilding: drawMainBuilding,
  arrivalHall: drawArrivalHall,
  townHall: drawTownHall,
  squareHouses: drawSquareHouses,
  platforms: drawPlatforms,
  overhead: drawOverhead,
  square: drawSquare,
  college: drawCollege,
  annex: drawAnnex,
  postOffice: drawPostOffice,
  roundhouse: drawRoundhouse,
};

const FEW_COPIES = 3000;

/** What the station needs of the running city */
export interface StationCity extends GroundOfCity {
  /** Draws into a batch of its own and returns the group with its meshes */
  collect: (name: string, draw: (group: Group, batch: CityBatch) => void) => Group;
  heightOnTile: (tile: StationTile, x: number, z: number) => number;
  /** Distance from which the fine details are hidden */
  detailDistance: number;
  /** Puts the models of the trains in the place of the plain ones */
  dressTrains: (plain: Group, cars: readonly StandingCar[]) => void;
  /** The same for the buses that wait on the square */
  dressBuses: (plain: Group, buses: readonly StandingBus[]) => void;
}

const isSolid = (body: BufferGeometry): boolean => /^(Box|Cylinder)/.test(body.type);

/** Only large boxes and cylinders cast shadows */
function castShadows(group: Group): void {
  for (const child of group.children)
    if (
      child instanceof InstancedMesh &&
      isSolid(child.geometry as BufferGeometry) &&
      child.count < FEW_COPIES
    )
      child.castShadow = true;
}

/**
 * Station St. Gallen with its square. The pictures are painted at once, the buildings when a tile is drawn.
 * The walls and roofs come from the survey in the tile.
 */
export class Station {
  readonly #tools: PlaceTools;
  readonly #city: StationCity;
  readonly #grid: TrackGrid;
  readonly #look: StationLook;
  readonly #fields: ReturnType<typeof groundFields>;

  constructor(tools: PlaceTools, city: StationCity, place: StationContent) {
    this.#tools = tools;
    this.#city = city;
    this.#grid = new TrackGrid(place.axes, place.openings);
    this.#look = { materials: createStationMaterials(tools, place), place };
    this.#fields = groundFields(this.#grid, place);
  }

  /** Shows the time on the binary clock of the arrival hall */
  paintClock(): void {
    this.#look.materials.binaryClock.paint();
  }

  get tiles(): string[] {
    return Object.keys(this.#look.place.tiles);
  }

  drawTile(key: string, tile: StationTile, group: Object3D): void {
    const spec = this.#look.place.tiles[key];
    if (!spec) return;
    const city = this.#city;
    const grid = this.#grid;
    const random = createRandomFor(tile.i * 71 + tile.j * 13 + 400);
    prepareGround(tile, grid, this.#fields, city);
    const groundAt = (x: number, z: number): number => city.heightOnTile(tile, x, z);
    let site: StationSite | undefined;
    const main = city.collect(`${tile.key}/bahnhof`, (_, batch) => {
      site = new StationSite({ tile, grid, batch }, random, groundAt);
      for (const part of spec.parts) if (part !== 'trains') PARTS[part](site, this.#look);
    });
    if (!site) return;
    const drawn = site;
    this.#addRods(main, drawn);
    const near = this.#drawDetails(tile, drawn);
    const [x, z] = spec.centre;
    const lod = new LOD();
    near.position.set(-x, 0, -z);
    near.updateMatrix();
    lod.position.set(x, 0, z);
    lod.addLevel(near, 0);
    lod.addLevel(new Object3D(), city.detailDistance);
    group.add(main, lod);
    castShadows(main);
    if (spec.parts.includes('trains'))
      group.add(this.#drawStanding(`${tile.key}/bahnhof-zuege`, drawn, drawTrains, city.dressTrains));
    if (spec.parts.includes('square'))
      group.add(this.#drawStanding(`${tile.key}/bahnhof-busse`, drawn, drawBuses, city.dressBuses));
  }

  /** Trains or buses in a batch of their own, which their models replace */
  #drawStanding<Vehicle>(
    name: string,
    site: StationSite,
    draw: (site: StationSite, look: StationLook) => Vehicle[],
    dress: (plain: Group, vehicles: readonly Vehicle[]) => void,
  ): Group {
    site.rods = [];
    let vehicles: Vehicle[] = [];
    const plain = this.#city.collect(name, (_, batch) => {
      site.batch = batch;
      vehicles = draw(site, this.#look);
    });
    this.#addRods(plain, site);
    castShadows(plain);
    const standing = new Group();
    standing.add(plain);
    if (vehicles.length) dress(plain, vehicles);
    return standing;
  }

  /** Glazing bars, railings and rails, only shown close by */
  #drawDetails(tile: StationTile, site: StationSite): Group {
    const held = [...site.details];
    site.rods = [];
    const near = this.#city.collect(`${tile.key}/bahnhof-fein`, (_, batch) => {
      site.batch = batch;
      for (const draw of held) draw();
    });
    this.#addRods(near, site);
    near.traverse((object) => {
      object.castShadow = false;
    });
    return near;
  }

  #addRods(group: Group, site: StationSite): void {
    addRods(group, site.rods, this.#tools.shapes.cube, this.#tools.kit.materials.plain);
  }
}
