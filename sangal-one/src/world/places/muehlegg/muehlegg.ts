import type { MuehleggContent } from '../../../content/schemas/muehlegg';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { DistrictTile, Districts } from '../place-kit/district-tile';
import { setHouseLooks } from '../place-kit/house-looks';
import { drawGorge } from './gorge';
import { animateWater, createCarMaterials, createHallMaterials } from './materials';
import { drawRailway } from './railway';
import type { SouthKit } from './south-kit';
import { paintStreamGround, TILES } from './stream-ground';
import { drawValleyHall } from './valley-hall';
import type { CarMaterials } from './materials';

/** Valley station of the Mühleggbahn: hall, funicular, waterfall and brook of the gorge */
export function setUpMuehlegg(
  tools: PlaceTools,
  districts: Districts,
  content: MuehleggContent,
  south: SouthKit,
): CarMaterials {
  setHouseLooks(districts.houseLooks, content.houseLooks);
  const materials = createHallMaterials(tools, south);
  animateWater(materials);
  const car = createCarMaterials(tools, south, content.labels.carSide, content.labels.carRoof);
  const site = (tile: DistrictTile, batch: CityBatch) => ({
    tools,
    districts,
    tile,
    batch,
    south,
    materials,
  });
  paintStreamGround(districts, content.stream);
  districts.onTile('1,3', (tile, _group, batch) => {
    drawValleyHall(site(tile, batch), content);
  });
  districts.onTile('2,3', (tile, _group, batch) => {
    drawRailway(site(tile, batch));
  });
  for (const key of TILES)
    districts.onTile(key, (tile, _group, batch) => {
      drawGorge(site(tile, batch), content.stream);
    });
  return car;
}
