// SANGAL ONE · Neumarkt. Drawn by world/places/neumarkt/, content in content/2027/neumarkt.json
import { content } from '../../core/loaded-data.js';
import { QUARTER_HOUSES, landmark, paintHooks, tileHooks } from '../district-build.js';
import { tileHeight } from '../districts.js';
import { placeTools } from '../place-tools.js';
import { NEUMARKT_TILE, Neumarkt } from '../../../world/places/neumarkt/neumarkt';

export function setup() {
  const place = content.neumarkt;
  for (const houseId of place.hiddenHouses) QUARTER_HOUSES[houseId] = { hide: true };
  const neumarkt = new Neumarkt(place);
  landmark(NEUMARKT_TILE, (tile, group, batch) =>
    neumarkt.draw(placeTools(), { tile, group, batch, heightOnTile: tileHeight }),
  );
  tileHooks.push((tile, phase) => {
    if (!phase && tile.key === NEUMARKT_TILE) neumarkt.lowerTrees(tile);
  });
  paintHooks.push((tile, context, phase) => {
    if (tile.key === NEUMARKT_TILE) neumarkt.paintGround(tile, context, !!phase);
  });
}
