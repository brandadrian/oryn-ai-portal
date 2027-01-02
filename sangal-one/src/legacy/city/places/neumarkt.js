// SANGAL ONE · Neumarkt. Drawn by world/places/neumarkt/, content in content/2027/neumarkt.json
import { parts } from '../../parts.js';
import { content } from '../../core/loaded-data.js';
import { NEUMARKT_TILE, Neumarkt } from '../../../world/places/neumarkt/neumarkt';

export function setup() {
  const place = content.neumarkt;
  for (const houseId of place.hiddenHouses) parts.districtBuild.QUARTER_HOUSES[houseId] = { hide: true };
  const neumarkt = new Neumarkt(place);
  parts.districtBuild.landmark(NEUMARKT_TILE, (tile, group, batch) =>
    neumarkt.draw(parts.placeTools.placeTools(), {
      tile,
      group,
      batch,
      heightOnTile: parts.districts.tileHeight,
    }),
  );
  parts.districtBuild.tileHooks.push((tile, phase) => {
    if (!phase && tile.key === NEUMARKT_TILE) neumarkt.lowerTrees(tile);
  });
  parts.districtBuild.paintHooks.push((tile, context, phase) => {
    if (tile.key === NEUMARKT_TILE) neumarkt.paintGround(tile, context, !!phase);
  });
}
