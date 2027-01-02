import { staysOffStreet } from '../../domain/people/walk-net';
import type { VisitSurroundings } from '../../domain/visits/visit';
import { WalkField } from '../../domain/visits/walk-field';
import { distanceBetween, isLineFree, type Point } from '../../shared/geometry';
import type { GameWorld } from './game-world';

const FIELD_SECONDS = 0.7;
const BODY_CLEARANCE = 0.45;
const SQUEEZE_CLEARANCE = 0.25;
const PLAYER_CLEARANCE = 1.3;
const VEHICLE_CLEARANCE = 0.5;
const LINE_STEP = 0.3;
const HIDDEN_RING = [17, 28] as const;
const HIDDEN_TRIES = 60;
/** Waypoints half a metre apart. Places behind a whole block of houses are too far to walk. */
const LONGEST_WAY = 90;

/** What all visitors share: one field of ways around the player, renewed only as often as needed. */
export class Surroundings {
  #world: GameWorld;
  #field: WalkField | null = null;
  #age = 0;

  constructor(world: GameWorld) {
    this.#world = world;
  }

  update(seconds: number): void {
    this.#age += seconds;
    if (this.#age > FIELD_SECONDS) this.#field = null;
  }

  forVisitor(): VisitSurroundings {
    const world = this.#world;
    return {
      player: world.player(),
      pathToPlayer: (from) => this.#currentField().pathFrom(from),
      isLineFree: (from, to) =>
        staysOffStreet(from, to, world.isStreet) &&
        isLineFree(from, to, LINE_STEP, (x, z) => world.clearanceAt(x, z) > BODY_CLEARANCE - 0.05),
      canStandAt: (place, from) => this.#canStandAt(place, from),
      isSeen: ({ x, z }) => world.isSeen(x, z),
      hiddenPlace: () => this.hiddenPlace(),
    };
  }

  /** A reachable place some metres away that the player does not see. If all are in sight, the farthest one tried. */
  hiddenPlace(): Point | null {
    const places = this.#currentField().placesBetween(...HIDDEN_RING);
    let fallback: Point | null = null;
    let farthest = 0;
    for (let i = 0; i < HIDDEN_TRIES && places.length > 0; i++) {
      const place = places[Math.floor(Math.random() * places.length)];
      if (!place || this.#world.clearanceAt(place.x, place.z) < 0.7) continue;
      if (this.#currentField().pathFrom(place).length > LONGEST_WAY) continue;
      if (!this.#world.isSeen(place.x, place.z)) return place;
      const distance = distanceBetween(place, this.#world.player());
      if (distance > farthest) {
        farthest = distance;
        fallback = place;
      }
    }
    return fallback;
  }

  #canStandAt(place: Point, from: Point): boolean {
    const { clearanceAt, vehicleDistance } = this.#world;
    const clearance = clearanceAt(place.x, place.z);
    const isFree = clearance > SQUEEZE_CLEARANCE || clearance > clearanceAt(from.x, from.z);
    if (!isFree) return false;
    const gap = vehicleDistance(place.x, place.z);
    return gap > 0.25 || gap > vehicleDistance(from.x, from.z);
  }

  #currentField(): WalkField {
    if (this.#field) return this.#field;
    const player = this.#world.player();
    const { clearanceAt, vehicleDistance } = this.#world;
    this.#age = 0;
    this.#field = new WalkField(
      player,
      (x, z) => {
        const isBesidePlayer = Math.hypot(x - player.x, z - player.z) < PLAYER_CLEARANCE;
        return (
          clearanceAt(x, z) > (isBesidePlayer ? 0.1 : BODY_CLEARANCE) &&
          vehicleDistance(x, z) > VEHICLE_CLEARANCE
        );
      },
      this.#world.isStreet,
    );
    return this.#field;
  }
}
