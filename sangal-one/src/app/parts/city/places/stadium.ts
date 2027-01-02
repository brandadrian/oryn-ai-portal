// Football ground in Winkeln. Drawn by world/places/stadium/, content in content/2027/stadium.json
import { createRandomFor } from '../../../../shared/random';
import { HOUSE, STADIUM_TILES, Stadium, WESTCENTER } from '../../../../world/places/stadium/stadium';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  const { landmark, QUARTER_HOUSES } = parts.districtBuild;
  QUARTER_HOUSES[HOUSE] = { hide: true };
  QUARTER_HOUSES[WESTCENTER] = { wall: 0x8ea6b6, roof: 0x6c767c };
  const stadium = new Stadium(
    {
      grid: () => parts.districts.districts,
      squad: () => ({
        body: parts.people.bodyGeo,
        shirt: parts.people.shirtGeo,
        trousers: parts.people.trousers,
        material: parts.districtBuild.boxMat,
      }),
      randomFor: createRandomFor,
    },
    content.stadium,
  );
  for (const key of STADIUM_TILES)
    landmark(key, (tile, group, batch) => {
      stadium.draw(parts.placeTools.placeTools(), batch, tile, group);
    });
}
