import type { DistrictMap } from './district-map';
import type { CityTile, FlatLine } from './tile';

/** In decimetres, a street further away does not name the place */
const FAR_DM = 350;
const SEARCHED_DM = 900;

/** Distance in decimetres to a line in centimetres. */
function distanceToLine(line: FlatLine, x: number, z: number): number {
  let shortest = Infinity;
  for (let i = 2; i < line.length; i += 2) {
    const [fromX = 0, fromZ = 0, toX = 0, toZ = 0] = line.slice(i - 2, i + 2);
    const [dx, dz] = [toX - fromX, toZ - fromZ];
    const share = Math.max(0, Math.min(1, ((x - fromX) * dx + (z - fromZ) * dz) / (dx * dx + dz * dz || 1)));
    shortest = Math.min(shortest, Math.hypot(fromX + dx * share - x, fromZ + dz * share - z) / 10);
  }
  return shortest;
}

function nearestStreet({ cx, cz, roads }: CityTile, x: number, z: number): string | undefined {
  let shortest = SEARCHED_DM;
  let nearest: string | undefined;
  for (const [name, , , , line] of roads) {
    if (!name) continue;
    const distance = distanceToLine(line, (x - cx) * 100, (z - cz) * 100);
    if (distance < shortest) [shortest, nearest] = [distance, name];
  }
  return shortest < FAR_DM ? nearest : undefined;
}

function nearestQuarter(districts: DistrictMap, x: number, z: number): string | undefined {
  let shortest = 1e9;
  let nearest: string | undefined;
  for (const [name, , placeX, placeZ] of districts.places) {
    const distance = Math.hypot(placeX - x, placeZ - z);
    if (distance < shortest) [shortest, nearest] = [distance, name];
  }
  return nearest;
}

/** Name of the street or, far from all streets, of the quarter. Empty where nothing is loaded. */
export function nameOfPlace(districts: DistrictMap, x: number, z: number): string {
  const tile = districts.tileAt(x, z);
  if (!tile) return '';
  return nearestStreet(tile, x, z) ?? nearestQuarter(districts, x, z) ?? 'St. Gallen';
}
