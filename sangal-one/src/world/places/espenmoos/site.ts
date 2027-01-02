import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { DistrictTile, Districts } from '../place-kit/district-tile';

/** Behind this line the ground is flat, the tile there may not be loaded yet */
const FLAT_WEST_OF_M = 1455;
const FLAT_HEIGHT_M = -16.9;

/** What every part of the sports ground needs for drawing */
export interface Ground {
  tools: PlaceTools;
  districts: Districts;
  tile: DistrictTile;
  batch: CityBatch;
}

export const heightAt = ({ districts, tile }: Ground, x: number, z: number): number =>
  x < FLAT_WEST_OF_M ? FLAT_HEIGHT_M : districts.tileHeight(tile, x, z);

export const block = ({ tile }: Ground, x: number, z: number, radius: number): void => {
  tile.trunks.push([x, z, radius]);
};

/** A part of the facade kit with its turn and tilt */
export function put(
  { batch }: Ground,
  kind: string,
  at: Position,
  [width, height, depth]: readonly [number, number, number],
  { turn, tilt = 0, color }: { turn: number; tilt?: number; color: number },
): void {
  batch.part(kind, at, [width, height, depth], [turn, tilt], color);
}
