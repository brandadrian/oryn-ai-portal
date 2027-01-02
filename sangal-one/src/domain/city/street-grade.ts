// Levels the measured ground across a street. The grid of heights is too coarse for a steep bank
// right beside a street, without this the pavement climbs the bank and the asphalt bulges.
import type { CityTile, TileGrid } from './tile';

export interface StreetGrade {
  /** Metres from the middle of the street that are level with it */
  flat: number;
  /** Metres beyond that in which the ground goes back to its measured height */
  blend: number;
  /** Middle of the street with its height: x, z, y */
  lines: readonly (readonly (readonly [number, number, number])[])[];
}

/** Height of the street at the nearest place of its middle, and the distance to it */
function nearest(x: number, z: number, { lines }: StreetGrade): [distance: number, height: number] {
  let best: [number, number] = [Infinity, 0];
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const [ax, az, ay] = line[i - 1] ?? [0, 0, 0];
      const [bx, bz, by] = line[i] ?? [0, 0, 0];
      const [dx, dz] = [bx - ax, bz - az];
      const share = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const distance = Math.hypot(x - ax - dx * share, z - az - dz * share);
      if (distance < best[0]) best = [distance, ay + (by - ay) * share];
    }
  return best;
}

const CM = 100;

/** Changes the heights of a tile. Neighbouring tiles get the same heights along their common edge. */
export function gradeTile(tile: CityTile, { step, pointsPerSide }: TileGrid, grade: StreetGrade): void {
  for (let index = 0; index < pointsPerSide ** 2; index++) {
    const x = tile.x0 + (index % pointsPerSide) * step;
    const z = tile.z0 + Math.floor(index / pointsPerSide) * step;
    const [distance, height] = nearest(x, z, grade);
    if (distance >= grade.flat + grade.blend) continue;
    const share = Math.min(1, (grade.flat + grade.blend - distance) / grade.blend);
    const measured = tile.ground[index] ?? 0;
    tile.ground[index] = Math.round(measured + (height * CM - measured) * share);
  }
}

/** Takes away the trees of the measured city that would stand on the asphalt of the levelled street */
export function clearStreet(tile: CityTile, grade: StreetGrade, halfWidth: number): void {
  const isBeside = (x: number, z: number) =>
    nearest(tile.cx + x / CM, tile.cz + z / CM, grade)[0] >= halfWidth;
  tile.trunks = tile.trunks.filter((_, i) => isBeside(tile.trees[i]?.[0] ?? 0, tile.trees[i]?.[1] ?? 0));
  tile.trees = tile.trees.filter(([x, z]) => isBeside(x, z));
}
