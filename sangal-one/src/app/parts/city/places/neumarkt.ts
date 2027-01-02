// Neumarkt. Drawn by world/places/neumarkt/, content in content/2027/neumarkt.json
import { NEUMARKT_TILE, Neumarkt } from '../../../../world/places/neumarkt/neumarkt';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  const place = content.neumarkt;
  const { collect, landmark, paintHooks, QUARTER_HOUSES, tileHooks } = parts.districtBuild;
  for (const houseId of place.hiddenHouses) QUARTER_HOUSES[houseId] = { hide: true };
  const neumarkt = new Neumarkt(place, { collect, detailDistance: parts.levels.DETAIL.walls });
  landmark(NEUMARKT_TILE, (tile, group, batch) => {
    const heightOnTile = parts.districts.tileHeight;
    neumarkt.draw(parts.placeTools.placeTools(), { tile, group, batch, heightOnTile });
  });
  tileHooks.push((tile, phase) => {
    if (!phase && tile.key === NEUMARKT_TILE) neumarkt.lowerTrees(tile);
  });
  paintHooks.push((tile, context, phase) => {
    if (tile.key === NEUMARKT_TILE) neumarkt.paintGround(tile, context, phase === 1);
  });
}
