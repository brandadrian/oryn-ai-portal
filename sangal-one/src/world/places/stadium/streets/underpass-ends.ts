// Both ends of the underpass below Zürcher Strasse: a concrete wall with a dark opening. Nobody can go through
import type { CityBatch } from '../../../building-kit/city-batch';
import type { DistrictTile } from '../../place-kit/district-tile';
import type { Place } from './marks';

interface End {
  tile: string;
  at: Place;
  /** Direction out of the tunnel, length 1 */
  out: Place;
  width: number;
}

const ENDS: readonly End[] = [
  { tile: '-25,11', at: [-5273.5, 1879.5], out: [0.5, -0.87], width: 15 },
  { tile: '-25,11', at: [-5300, 1917], out: [-0.34, 0.94], width: 13 },
];
const WALL = { top: -16.9, bottom: -25.5, thickness: 0.6, color: 0xaaa79e };
const OPENING = { top: -18.9, share: 0.84, color: 0x14171a };
const RAIL = { height: 1, color: 0x8d9497 };

const turnOf = ([outX, outZ]: Place): number => Math.atan2(outX, outZ);
const movedBy = ([x, z]: Place, [outX, outZ]: Place, distance: number): Place => [
  x + outX * distance,
  z + outZ * distance,
];

export function drawUnderpassEnds({ key }: DistrictTile, batch: CityBatch): void {
  for (const { tile, at, out, width } of ENDS) {
    if (tile !== key) continue;
    const box = (
      [x, z]: Place,
      [bottom, top]: readonly [number, number],
      [length, depth]: readonly [number, number],
      color: number,
    ): void => {
      batch.part('part', [x, (bottom + top) / 2, z], [length, top - bottom, depth], turnOf(out), color);
    };
    box(at, [WALL.bottom, WALL.top], [width, WALL.thickness], WALL.color);
    box(
      movedBy(at, out, WALL.thickness / 2),
      [WALL.bottom, OPENING.top],
      [width * OPENING.share, 0.1],
      OPENING.color,
    );
    box(at, [WALL.top + RAIL.height - 0.08, WALL.top + RAIL.height], [width, 0.08], RAIL.color);
  }
}

/** Every tile only knows its own obstacles, so the walls are added to the one they stand on. */
export function addUnderpassSolids(tile: DistrictTile): void {
  for (const { tile: key, at, out, width } of ENDS) {
    if (key !== tile.key) continue;
    const along: Place = [out[1], -out[0]];
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    const outline = corners.flatMap(([side, depth]) =>
      movedBy(movedBy(at, along, (side * width) / 2), out, (depth * WALL.thickness) / 2),
    );
    const [xs, zs] = [outline.filter((_, i) => i % 2 === 0), outline.filter((_, i) => i % 2 === 1)];
    tile.solids.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), outline]);
  }
}
