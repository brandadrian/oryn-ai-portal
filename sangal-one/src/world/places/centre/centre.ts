import type { Object3D } from 'three';
import type { CentreContent } from '../../../content/schemas/centre';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { createLettering } from '../lettering';
import type { MeasuredTile } from '../measured-tile';
import { drawCongressFronts, drawSchoolFronts } from './centre-fronts';
import { drawHotelEinstein } from './hotel-einstein';

/** Draws one part of the place into the batch of its tile */
export type DrawOnTile = (tools: PlaceTools, tile: MeasuredTile, group: Object3D, batch: CityBatch) => void;

/**
 * Edge of the inner city: Hotel Einstein with the congress house, new building of the Kantonsschule.
 * The letters are painted at once, the buildings when their tile is drawn.
 */
export function createCentre(content: CentreContent): [tile: string, draw: DrawOnTile][] {
  const { hotel, congress, school } = content;
  const letters = { name: createLettering(hotel.name), gable: createLettering(hotel.gable) };
  const sign = createLettering(congress.sign);
  return [
    [
      hotel.tile,
      (tools, _tile, group, batch) => {
        drawHotelEinstein(tools, batch, group, { hotel, letters });
      },
    ],
    [
      congress.tile,
      (_tools, tile, _group, batch) => {
        drawCongressFronts(batch, tile, { congress, sign });
      },
    ],
    [
      school.tile,
      (_tools, tile, _group, batch) => {
        drawSchoolFronts(batch, tile, school);
      },
    ],
  ];
}
