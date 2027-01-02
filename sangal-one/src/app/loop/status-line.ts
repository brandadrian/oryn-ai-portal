// What the display shows: where the player is, how fast, and the next stop of the tour
import type { Point } from '../../shared/geometry';
import { distanceBetween } from '../../shared/geometry';

export type NamedLine = readonly [line: readonly (readonly [x: number, z: number])[], name: string];
export type TourStop = readonly [x: number, z: number, name: string, ...rest: unknown[]];

const STOP_NAME_M = 14;
const STOP_REACHED_M = 9;
/** Near its edge the streets of the districts are closer than those of the old town */
const INNER_OLD_TOWN = { minX: -290, maxX: 170, minZ: -370, maxZ: 205 };
const ABBEY = { minX: -65, maxX: 100, minZ: 73, maxZ: 132, name: 'Klosterplatz' };

const isIn = (area: Omit<typeof ABBEY, 'name'>, { x, z }: Point): boolean =>
  x > area.minX && x < area.maxX && z > area.minZ && z < area.maxZ;
const isOutsideOf = ({ minX, maxX, minZ, maxZ }: typeof INNER_OLD_TOWN, { x, z }: Point): boolean =>
  x > maxX || x < minX || z > maxZ || z < minZ;

function nearestName(lines: readonly NamedLine[], { x, z }: Point): string {
  let name = 'Altstadt';
  let shortest = Infinity;
  for (const [line, own] of lines)
    for (const [cornerX, cornerZ] of line) {
      const distance = Math.hypot(x - cornerX, z - cornerZ);
      if (distance < shortest) [shortest, name] = [distance, own];
    }
  return name;
}

const placeOf = ([x, z]: TourStop): Point => ({ x, z });

/** Name of the place of the player. `districtName` is empty where nothing is known. */
export function nameOfPlayerPlace(
  at: Point,
  streets: readonly NamedLine[],
  stops: readonly TourStop[],
  districtName: (x: number, z: number) => string | undefined,
): string {
  if (isIn(ABBEY, at)) return ABBEY.name;
  const stop = stops.findLast((place) => distanceBetween(placeOf(place), at) < STOP_NAME_M);
  if (stop) return stop[2];
  const name = isOutsideOf(INNER_OLD_TOWN, at) ? (districtName(at.x, at.z) ?? '') : '';
  return name || nearestName(streets, at);
}

/** Goes on to the next stop when the player has reached this one. */
export function nextStopOf(stops: readonly TourStop[], index: number, at: Point): number {
  const stop = stops[index];
  return stop && distanceBetween(placeOf(stop), at) < STOP_REACHED_M ? index + 1 : index;
}

export interface StatusTexts {
  place: string;
  count: string;
  message: string;
}

/** Texts while the player explores on their own. `speed` is null on foot. */
export const describeExploring = (name: string, speed: number | null): StatusTexts => ({
  place: speed === null ? 'St. Gallen　•　CH' : `${toKmh(speed)} km/h`,
  count: '',
  message: name,
});

/** Texts during the tour of the old town */
export function describeTour(
  name: string,
  speed: number | null,
  stops: readonly TourStop[],
  index: number,
  at: Point,
): StatusTexts {
  const stop = stops[index];
  return {
    place: `${name}  ·  ${speed === null ? 'Zu Fuss' : `${toKmh(speed)} km/h`}`,
    count: `ALTSTADTTOUR   ${index} / ${stops.length}`,
    message: stop ? `${stop[2]} · ${Math.round(distanceBetween(placeOf(stop), at))} m` : 'Tour geschafft',
  };
}

const toKmh = (speed: number): number => Math.round(Math.abs(speed) * 3.6);
