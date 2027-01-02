import type { Group } from 'three';
import type { ParkContent, StationParksContent } from '../../../content/schemas/station-parks';
import { createRandomFor } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { TileView } from '../../city/district/tile-view';
import { drawFlowerBed } from './flower-bed';
import { drawFountain } from './fountain';
import { drawGlaceStand } from './glace-stand';
import { addParkParts } from './park-site';
import { drawStatue } from './statue';

const CM = 100;

/** Gravel instead of the measured lawn, for the picture of the ground and for the steps */
export function layGravel(tile: Pick<TileView, 'areas' | 'cx' | 'cz'>, { gravel }: ParkContent): void {
  if (!gravel) return;
  const ring = gravel.flatMap(([x, z]) => [(x - tile.cx) * CM, (z - tile.cz) * CM]);
  tile.areas.push(['gravel', [ring]]);
}

/** Everything of one park except its trees, which are measured, and its benches with the people */
export function drawPark(
  tools: PlaceTools,
  [tile, group, batch]: readonly [TileView, Group, CityBatch],
  park: ParkContent,
  stand: StationParksContent['stand'],
): void {
  addParkParts(tools);
  const site = { tools, batch, tile, group, random: createRandomFor(park.fountain.at[0] * CM) };
  drawFountain(site, park.fountain);
  if (park.statue) drawStatue(site, park.statue);
  for (const bed of park.beds) drawFlowerBed(site, bed);
  drawGlaceStand(site, park.stand, stand);
}
