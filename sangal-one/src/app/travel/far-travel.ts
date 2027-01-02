import type { Area } from '../../domain/map/area';
import type { Point } from '../../shared/geometry';

const EDGE_M = 240;
const ATTEMPTS = 4;
const LOAD_RADIUS_M = 100;

export interface FarTravelWorld {
  area: Area;
  loadAround: (x: number, z: number, radius: number) => Promise<unknown>;
  /** The closest place on foot, null while the ground is missing. */
  nearestOutside: (target: Point) => Point | null;
  /** Tells where the player is going, null after the arrival. */
  setTarget: (target: Point | null) => void;
  onDeparture: (target: Point, reach: number) => void;
  onArrival: (place: Point) => void;
  onFailure: (retry: () => void) => void;
}

/** Jump to a part of the city that is not loaded yet. A new jump replaces the one before. */
export class FarTravel {
  readonly #world: FarTravelWorld;
  #turn = 0;

  constructor(world: FarTravelWorld) {
    this.#world = world;
  }

  /** A wished place keeps away from the edge of the city, an exact one was already walked on. */
  async go(wish: Point, then?: () => void, isExact = false): Promise<void> {
    const turn = ++this.#turn;
    const { west, east, north, south } = this.#world.area;
    const edge = isExact ? 0 : EDGE_M;
    const target = {
      x: Math.max(west + edge, Math.min(east - edge, wish.x)),
      z: Math.max(north + edge, Math.min(south - edge, wish.z)),
    };
    this.#world.setTarget(target);
    this.#world.onDeparture(target, LOAD_RADIUS_M);
    let place: Point | null = null;
    // Tiles at the target can be dropped while the player still stands at the old place: then load them again
    for (let i = 0; i < ATTEMPTS && !place; i++) {
      await this.#world.loadAround(target.x, target.z, LOAD_RADIUS_M);
      if (turn !== this.#turn) return;
      place = this.#world.nearestOutside(target);
    }
    this.#world.setTarget(null);
    if (!place) {
      this.#world.onFailure(() => void this.go(wish, then, isExact));
      return;
    }
    this.#world.onArrival(place);
    then?.();
  }
}
