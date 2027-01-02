// The rental scooters around the player: groups are parked step by step as the ground loads, near ones join the
// fleet so that people, cars and the player notice them, and the ridden one swaps to the model with a turning fork.
import * as THREE from 'three';
import type { Vehicle } from '../../domain/traffic/fleet';
import type { VehicleType } from '../../domain/traffic/vehicle';
import {
  parkGroup,
  planQuarter,
  plannedGroups,
  type ParkingWorld,
  type PlannedGroup,
  type QuarterTile,
} from '../../domain/traffic/scooter-parking';
import type { ParkedScooters, RiddenScooter } from './scooter-drawing';
import type { ScooterGeometries } from './scooter-parts';

const SEARCH_AHEAD_M = 40;
const FLEET_DISTANCE_M = 50;
const FLEET_DISTANCE_RIDDEN_M = 170;
const UPDATE_INTERVAL_MS = 300;

export interface RentalScooter {
  type: VehicleType;
  group: THREE.Object3D;
  x: number;
  z: number;
  a: number;
  v: number;
  ai: null;
  left: number;
  livery: number;
  wasRidden: boolean;
  isInFleet: boolean;
  isShown: boolean;
  front?: RentalScooter;
}

export interface ScooterTile extends QuarterTile {
  key: string;
  ground?: unknown;
}

export interface ScooterSurroundings {
  type: VehicleType;
  player: { x: number; z: number; ride: unknown };
  tiles: () => ReadonlyMap<string, ScooterTile>;
  tileDistance: (tile: ScooterTile, x: number, z: number) => number;
  tilesAround: (x: number, z: number, radius: number) => Iterable<string>;
  isGroundLoaded: (x: number, z: number) => boolean;
  fleet: Vehicle[];
  placeVehicle: (scooter: RentalScooter) => void;
  now: () => number;
  drawDistance: number;
  searchBudget: number;
}

export interface ScooterLooks {
  geometries: readonly ScooterGeometries[];
  parked: ParkedScooters;
  ridden: RiddenScooter;
}

// "front" points to the scooter itself: traffic never takes vehicles with a front part back into traffic.
// "left" marks it as parked, so that nobody drives or moves it
function createScooter(
  type: VehicleType,
  x: number,
  z: number,
  angle: number,
  livery: number,
): RentalScooter {
  const scooter: RentalScooter = {
    type,
    group: new THREE.Object3D(),
    x,
    z,
    a: angle,
    v: 0,
    ai: null,
    left: 1,
    livery,
    wasRidden: false,
    isInFleet: false,
    isShown: false,
  };
  scooter.front = scooter;
  return scooter;
}

export class RentalScooters {
  readonly list: RentalScooter[] = [];
  #world: ScooterSurroundings;
  #looks: ScooterLooks;
  #parking: ParkingWorld;
  #waiting: PlannedGroup[];
  #plannedTiles = new Set<string>();
  #search: Generator<undefined> | null = null;
  #nextUpdate = 0;
  #needsRedraw = true;
  #lastRidden: RentalScooter | null = null;

  constructor(
    world: ScooterSurroundings,
    looks: ScooterLooks,
    ground: Omit<ParkingWorld, 'standing' | 'park'>,
  ) {
    this.#world = world;
    this.#looks = looks;
    this.#parking = {
      ...ground,
      standing: () => this.list,
      park: ({ x, z, a: angle, livery }) => this.list.push(createScooter(world.type, x, z, angle, livery)),
    };
    this.#waiting = plannedGroups(this.#parking);
  }

  isScooter(vehicle: unknown): vehicle is RentalScooter {
    return (vehicle as RentalScooter | null | undefined)?.type === this.#world.type;
  }

  /** Called once per picture, before the vehicles get their position */
  update(): void {
    this.#updateSurroundings();
    const { ride } = this.#world.player;
    const current = this.isScooter(ride) ? ride : null;
    if (current !== this.#lastRidden) {
      if (this.#lastRidden) this.#putBackOnGround(this.#lastRidden);
      if (current) this.#takeOver(current);
      this.#lastRidden = current;
      this.#needsRedraw = true;
    }
    this.#looks.ridden.group.visible = !!current;
    if (this.#needsRedraw) {
      this.#needsRedraw = false;
      this.#looks.parked.draw(this.list, this.#world.player, ride);
    }
  }

  #distance({ x, z }: { x: number; z: number }): number {
    return Math.hypot(x - this.#world.player.x, z - this.#world.player.z);
  }

  #planNearbyQuarters(): void {
    const { player, drawDistance, tileDistance } = this.#world;
    for (const tile of this.#world.tiles().values()) {
      if (
        !tile.ground ||
        this.#plannedTiles.has(tile.key) ||
        tileDistance(tile, player.x, player.z) >= drawDistance
      )
        continue;
      this.#plannedTiles.add(tile.key);
      planQuarter(tile, this.#waiting, this.#parking);
    }
  }

  #startNextSearch(): void {
    const { tiles, tilesAround, drawDistance } = this.#world;
    const isReady = (group: PlannedGroup) =>
      this.#distance(group) < drawDistance + SEARCH_AHEAD_M &&
      [...tilesAround(group.x, group.z, group.radius + 4)].every((key) => tiles().get(key)?.ground);
    const ready = this.#waiting.filter(isReady);
    if (!ready.length) return;
    const nearest = ready.reduce((best, group) =>
      this.#distance(group) < this.#distance(best) ? group : best,
    );
    this.#waiting.splice(this.#waiting.indexOf(nearest), 1);
    this.#search = parkGroup(nearest, this.#parking);
  }

  #continueSearch(): void {
    const end = this.#world.now() + this.#world.searchBudget;
    while (this.#search && this.#world.now() < end) {
      if (!this.#search.next().done) continue;
      this.#search = null;
      this.#nextUpdate = 0;
    }
  }

  #updateFleet(scooter: RentalScooter): void {
    const reach = scooter.wasRidden ? FLEET_DISTANCE_RIDDEN_M : FLEET_DISTANCE_M;
    const isNear = this.#distance(scooter) < reach;
    if (isNear === scooter.isInFleet) return;
    scooter.isInFleet = isNear;
    const { fleet } = this.#world;
    if (isNear) fleet.push(scooter);
    else fleet.splice(fleet.indexOf(scooter), 1);
  }

  #updateVisibility(scooter: RentalScooter): void {
    const shouldShow =
      this.#distance(scooter) < this.#world.drawDistance && this.#world.isGroundLoaded(scooter.x, scooter.z);
    if (shouldShow === scooter.isShown) return;
    if (shouldShow) {
      this.#world.placeVehicle(scooter);
      // Right after a jump the camera is still at the old place and placeVehicle skips the scooter: try again
      if (!scooter.group.visible) {
        this.#nextUpdate = 0;
        return;
      }
    }
    scooter.isShown = shouldShow;
    this.#needsRedraw = true;
  }

  #updateSurroundings(): void {
    this.#continueSearch();
    const now = this.#world.now();
    if (now < this.#nextUpdate) return;
    this.#nextUpdate = now + UPDATE_INTERVAL_MS;
    this.#planNearbyQuarters();
    if (!this.#search) this.#startNextSearch();
    for (const scooter of this.list) {
      if (scooter === this.#world.player.ride) continue;
      this.#updateFleet(scooter);
      this.#updateVisibility(scooter);
    }
  }

  #putBackOnGround(scooter: RentalScooter): void {
    scooter.group = new THREE.Object3D();
    scooter.wasRidden = true;
    scooter.isShown = true;
    this.#world.placeVehicle(scooter);
  }

  #takeOver(scooter: RentalScooter): void {
    scooter.group = this.#looks.ridden.group;
    const livery = this.#looks.geometries[scooter.livery];
    if (livery) this.#looks.ridden.wear(livery);
  }
}
