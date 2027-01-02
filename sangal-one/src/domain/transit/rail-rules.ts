import type { RailContent } from '../../content/schemas/rail';
import type { Point } from '../../shared/geometry';
import { TRACK_KIND, type Track } from './track';

type Service = RailContent['service'];

/** Number of different trains that run before the numbers repeat */
const TRAIN_CYCLE = 22;

/** Which line and which unit runs a trip; every second trip is the long line. */
export function tripIdentity(
  service: Service,
  direction: number,
  trip: number,
): { ref: string; destination: string; colour: string; unit: number } {
  const number = ((trip % TRAIN_CYCLE) + TRAIN_CYCLE) % TRAIN_CYCLE;
  const line = service.trains[number % 2 === 0 ? 0 : 1];
  return {
    ref: line?.ref ?? '',
    destination: line?.destinations[direction] ?? '',
    colour: line?.colour ?? '#000000',
    unit: (number * 3 + direction * 5) % service.unitNames.length,
  };
}

/** Side of the platform in the direction of travel: 1 right, -1 left. Stops without an entry are on the right. */
export function platformSide(service: Service, stopName: string | undefined, direction: number): 1 | -1 {
  const sides = stopName === undefined ? undefined : service.platformSides[stopName];
  return (sides?.[direction] ?? 1) === -1 ? -1 : 1;
}

/** The map ends at this stop: nobody rides on. */
export const isLastStop = (service: Service, direction: number, stopName: string | undefined): boolean =>
  stopName !== undefined && service.lastStops[direction] === stopName;

/** Why the player cannot get on a train right now, or null if they can. */
export function boardingRefusal(
  service: Service,
  train: { speed: number; direction: number; stopName: string | undefined },
): 'moving' | 'lastStop' | null {
  if (train.speed > 0.4) return 'moving';
  if (isLastStop(service, train.direction, train.stopName)) return 'lastStop';
  return null;
}

/** The doors open on the platform side after the train has stood for a moment and stay open until just before it leaves. */
export function doorsAreOpen(train: {
  atStop: boolean;
  rest: number;
  /** Seconds the train stands at the stop from arrival to departure */
  stand: number;
}): boolean {
  return train.atStop && train.rest > 2.4 && train.stand - train.rest > 1.2;
}

/** A train that is of interest for the road traffic */
export interface TrainOnTrack {
  direction: number;
  /** Distance of the front along the track */
  at: number;
  speed: number;
  isHalting: boolean;
  /** Seconds until it leaves the halt */
  rest: number;
}

/** A vehicle seen by the railway */
export interface RoadVehicle extends Point {
  /** Direction: 0 looks south */
  heading: number;
  halfLength: number;
}

const BEHIND = 1;
const WARNING_TIME = 3.5;
const WARNING_BASE = 10;

/**
 * Will a train come to the track at this place soon? Whoever stands on it already is not stopped,
 * so that the train leaves it free. `cells` tell which point of the track lies at a place.
 */
export function isTrainComing(
  trains: readonly TrainOnTrack[],
  tracks: readonly Track[],
  cellAt: (direction: number, x: number, z: number) => number | undefined,
  place: Point,
  vehicle: RoadVehicle,
): boolean {
  for (const train of trains) {
    const index = cellAt(train.direction, place.x, place.z);
    const kind = tracks[train.direction]?.kind[index ?? 0];
    if (index === undefined || kind === TRACK_KIND.bridge) continue;
    const reach = train.isHalting ? (train.rest > 6 ? 3 : 14) : train.speed * WARNING_TIME + WARNING_BASE;
    if (index < train.at - BEHIND || index > train.at + reach) continue;
    const front = Math.sin(vehicle.heading) * vehicle.halfLength;
    const side = Math.cos(vehicle.heading) * vehicle.halfLength;
    const points = [
      cellAt(train.direction, vehicle.x, vehicle.z),
      cellAt(train.direction, vehicle.x + front, vehicle.z - side),
      cellAt(train.direction, vehicle.x - front, vehicle.z + side),
    ];
    // Undefined compares false, a vehicle beyond the train does not count
    if (points.some((other) => (other ?? -Infinity) > train.at - BEHIND)) continue;
    return true;
  }
  return false;
}
