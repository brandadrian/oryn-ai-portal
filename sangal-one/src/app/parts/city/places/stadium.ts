// Football ground in Winkeln. Drawn by world/places/stadium/, content in content/2027/stadium.json
import { createRandomFor } from '../../../../shared/random';
import {
  FURNITURE_HALL,
  METAL_ROOFS,
  HOUSE,
  levelTerraceGround,
  paintTerraceGround,
  removeWaysAtDeck,
  STADIUM_TILES,
  Stadium,
  WESTCENTER,
} from '../../../../world/places/stadium/stadium';
import {
  addUnderpassSolids,
  drawUnderpassEnds,
} from '../../../../world/places/stadium/streets/underpass-ends';
import { STREET_TILES, StadiumStreets } from '../../../../world/places/stadium/streets/streets';
import { hexNumber } from '../../../../world/places/place-kit/house-looks';
import { content } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

/** Lanes of Zürcher Strasse and of the motorway beside the stadium */
function setupStreets(): void {
  const { landmark, paintHooks } = parts.districtBuild;
  const streets = new StadiumStreets(content.stadiumStreets);
  paintHooks.push((tile, context, phase) => {
    if (phase && STREET_TILES.includes(tile.key)) streets.paint(tile, context);
  });
  for (const key of STREET_TILES)
    landmark(key, (tile, group, batch) => {
      streets.draw(tile, group, batch, game.ground);
      drawUnderpassEnds(tile, batch);
      addUnderpassSolids(tile);
    });
}

export function setup(): void {
  const { landmark, paintHooks, QUARTER_HOUSES, tileHooks } = parts.districtBuild;
  QUARTER_HOUSES[HOUSE] = { hide: true };
  QUARTER_HOUSES[WESTCENTER] = { wall: 0x8ea6b6, roof: 0x5d584e };
  QUARTER_HOUSES[FURNITURE_HALL] = { wall: 0x1a56a8, roof: 0x8a8f5c };
  for (const [id, { wall, roof }] of Object.entries(content.stadium.halls))
    QUARTER_HOUSES[id] = { wall: hexNumber(wall), roof: hexNumber(roof) };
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
  stadium.addLevels(parts.decks.levels);
  tileHooks.push((tile, phase) => {
    if (phase || !STADIUM_TILES.includes(tile.key)) return;
    levelTerraceGround(tile, parts.districts.districts);
    removeWaysAtDeck(tile);
  });
  paintHooks.push((tile, context, phase) => {
    if (phase && STADIUM_TILES.includes(tile.key)) paintTerraceGround(tile, context);
  });
  setupStreets();
  for (const key of Object.keys(METAL_ROOFS))
    landmark(key, (tile, group) => {
      stadium.drawMetalRoofs(parts.placeTools.placeTools(), tile, group);
    });
  for (const key of STADIUM_TILES)
    landmark(key, (tile, group, batch) => {
      stadium.draw(parts.placeTools.placeTools(), batch, tile, group);
    });
}
