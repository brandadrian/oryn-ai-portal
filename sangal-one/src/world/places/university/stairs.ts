import type { CityBatch } from '../../building-kit/city-batch';
import type { DistrictTile, Districts } from '../place-kit/district-tile';
import { tileKeyAt } from '../place-kit/place-surface';

const STEP_M = 0.4;
const RAIL_STEP_M = 2.4;
const RAIL_COLOR = 0x4b5053;

const isInCampus = (x: number, z: number): boolean => x > -255 && x < -60 && z > -1000 && z < -690;

interface Flight {
  from: readonly [x: number, z: number];
  length: number;
  dx: number;
  dz: number;
  width: number;
  turn: number;
}

interface StairSite {
  tile: DistrictTile;
  batch: CityBatch;
  heightAt: (x: number, z: number) => number;
  /** Each tile draws only on its own ground, the neighbour may not be loaded yet */
  isMine: (x: number, z: number) => boolean;
}

/** The step lies just above the ground, so that nobody sinks into it */
function drawSteps(
  { batch, heightAt, isMine }: StairSite,
  { from, length, dx, dz, width, turn }: Flight,
): void {
  const count = Math.max(2, Math.round(length / STEP_M));
  const step = length / count;
  for (let index = 0; index < count; index++) {
    const along = (index + 0.5) * step;
    const x = from[0] + dx * along;
    const z = from[1] + dz * along;
    if (isMine(x, z))
      batch.part(
        'part',
        [x, heightAt(x, z) - 0.25, z],
        [width, 0.6, step + 0.04],
        [turn, 0],
        index % 2 ? 0xc9c5bb : 0xd6d2c8,
      );
  }
}

/** Hand rail on one side */
function drawRail(
  { batch, heightAt, isMine }: StairSite,
  { from, length, dx, dz, width, turn }: Flight,
): void {
  const side = width / 2 - 0.1;
  const px = -dz * side;
  const pz = dx * side;
  const count = Math.max(1, Math.round(length / RAIL_STEP_M));
  const at = (index: number): [number, number] => [
    from[0] + (dx * length * index) / count + px,
    from[1] + (dz * length * index) / count + pz,
  ];
  for (let index = 0; index <= count; index++) {
    const [x, z] = at(index);
    if (isMine(x, z))
      batch.part('part', [x, heightAt(x, z) + 0.5, z], [0.05, 1, 0.05], [turn, 0], RAIL_COLOR);
  }
  for (let index = 0; index < count; index++) {
    const start = at(index);
    const end = at(index + 1);
    const x = (start[0] + end[0]) / 2;
    const z = (start[1] + end[1]) / 2;
    const rise = heightAt(...end) - heightAt(...start);
    if (isMine(x, z))
      batch.part(
        'part',
        [x, (heightAt(...start) + heightAt(...end)) / 2 + 1, z],
        [Math.hypot(length / count, rise), 0.05, 0.05],
        [Math.atan2(-dz, dx), Math.atan2(rise, length / count)],
        RAIL_COLOR,
      );
  }
}

/** Real steps on all ways of the campus that are stairs on the map */
export function drawStairs(districts: Districts, tile: DistrictTile, batch: CityBatch): void {
  const site: StairSite = {
    tile,
    batch,
    heightAt: (x, z) => districts.tileHeight(tile, x, z),
    isMine: (x, z) => tileKeyAt(x, z) === tile.key,
  };
  for (const [, kind, , , line] of tile.roads)
    if (kind === 'steps')
      for (let i = 2; i < line.length; i += 2) {
        const from = [tile.cx + (line[i - 2] ?? 0) / 100, tile.cz + (line[i - 1] ?? 0) / 100] as const;
        const to = [tile.cx + (line[i] ?? 0) / 100, tile.cz + (line[i + 1] ?? 0) / 100] as const;
        const middleX = (from[0] + to[0]) / 2;
        const middleZ = (from[1] + to[1]) / 2;
        if (!isInCampus(middleX, middleZ)) continue;
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const dx = (to[0] - from[0]) / length;
        const dz = (to[1] - from[1]) / length;
        const width = Math.hypot(middleX + 143, middleZ + 768) < 22 ? 3.8 : 2;
        const flight: Flight = { from, length, dx, dz, width, turn: Math.atan2(dx, dz) };
        drawSteps(site, flight);
        if (length >= 2) drawRail(site, flight);
      }
}
