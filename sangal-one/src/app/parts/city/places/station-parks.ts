// Small parks at the station. Drawn by world/places/station-parks/, content in content/2027/station-parks.json,
// benches and people in people.json, the sale of the ice cream in people/glace.ts
import { drawPark, layGravel } from '../../../../world/places/station-parks/station-parks';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  const { parks, stand } = content.stationParks;
  const { landmark, tileHooks } = parts.districtBuild;
  tileHooks.push((tile, phase) => {
    if (!phase) for (const park of parks) if (park.tile === tile.key) layGravel(tile, park);
  });
  for (const park of parks)
    landmark(park.tile, (tile, group, batch) => {
      drawPark(parts.placeTools.placeTools(), [tile, group, batch], park, stand);
    });
}
