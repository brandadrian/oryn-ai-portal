// SANGAL ONE · Lets a bus of the timetable appear in time, out of sight and up the line from its stop
import type { RoadVehicle } from '../../traffic/road-vehicle';
import type { RideLine } from '../../transit/bus-types';
import { placeOnLane } from '../../../domain/traffic/path';
import type { IsStop, ServedStop } from '../../../domain/transit/departures';
import { spotOnLine } from '../../../domain/transit/bus-route';
import { FITS } from '../../../domain/traffic/vehicle';
import { game } from '../core/state';
import { parts } from '../parts';

/** Only near the player is there traffic */
const STOP_NEAR_PLAYER = 220;
/** A new bus stays this near to the player, farther ones are moved away again */
const PLACE_NEAR_PLAYER = 160;
/** It appears at least and at most so many metres up the line */
const UP_LINE = { least: 50, most: 400 } as const;
const PACE = 7;
const ON_LINE = 9;

/** Only here a bus is supplied */
export const isNearPlayer = ({ x, z }: ServedStop): boolean =>
  Math.hypot(x - game.x, z - game.z) <= STOP_NEAR_PLAYER;

/** Is a bus free to be moved to another line? */
function isSpare(vehicle: RoadVehicle, used: ReadonlySet<object>): boolean {
  const { type, left, x, z } = vehicle;
  if (type.bit !== FITS.bus || left || used.has(vehicle)) return false;
  if (vehicle === game.ride || vehicle === game.passenger || vehicle === parts.vehicles.ownCar) return false;
  return !vehicle.ai || !parts.traffic.seen(x, z, type.hl);
}

/**
 * Puts a spare bus on the line so that it reaches the stop in about `seconds`.
 * Returns it, or null if there is no spare bus or no hidden place.
 */
export function supplyBus(
  line: RideLine,
  isStop: IsStop,
  seconds: number,
  used: ReadonlySet<object>,
): RoadVehicle | null {
  const target = line.stops.find(isStop);
  if (!target || !isNearPlayer(target)) return null;
  const bus = parts.vehicles.fleet.find((vehicle) => isSpare(vehicle, used));
  if (!bus) return null;
  const wanted = Math.max(UP_LINE.least, seconds * PACE);
  let lineAt = 0;
  const isPlaced = placeOnLane(bus, parts.traffic.world, {
    reach: PLACE_NEAR_PLAYER,
    score: (x, z, heading) => {
      const spot = spotOnLine(line, { x, z, heading });
      const way = target.at - spot.at;
      if (spot.gap > ON_LINE || way < UP_LINE.least || way > UP_LINE.most) return null;
      return { value: Math.abs(way - wanted), keep: () => (lineAt = spot.at) };
    },
    onPlace: () => {
      parts.busRides.setLine(bus, line, lineAt);
    },
  });
  return isPlaced ? bus : null;
}
