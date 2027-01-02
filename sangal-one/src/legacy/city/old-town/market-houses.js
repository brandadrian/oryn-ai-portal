// SANGAL ONE · Houses at the market square and the Bohl. Descriptions: content/2027/market-square.json, surfaces: world/places/old-town/market-square/
import { HOUSES } from './houses.js';
import { formerOldTownHouses } from './houses-west.js';
import { content } from '../../core/loaded-data.js';
import { placeTools } from '../place-tools.js';
import {
  createBrick,
  createDarkTiles,
  createMarketMaterials,
} from '../../../world/places/old-town/market-square/market-materials';
import {
  addBlumenbergplatz,
  createOwnFacades,
} from '../../../world/places/old-town/market-square/own-facades';

export let rubble, slateRoof, sandstone, schiefer, HAND, backstein, dunkleZiegel;

/** The former names of own facades for measured.js, market.js and the places */
const formerFacade = ({ isOwn, isAtSquare, spire, ...facade }) => ({
  ...facade,
  ...(isOwn === undefined ? {} : { own: isOwn }),
  ...(isAtSquare === undefined ? {} : { platz: isAtSquare }),
  ...(spire === undefined ? {} : { helm: spire }),
});

export function setup() {
  const tools = placeTools();
  Object.assign(HOUSES, formerOldTownHouses(content.marketSquare));
  const materials = createMarketMaterials(tools);
  ({ rubble, slateRoof, sandstone, slate: schiefer } = materials);
  const facades = createOwnFacades(tools, materials);
  backstein = createBrick(tools);
  for (const id of ['396544239', '396544235'])
    Object.defineProperty(HOUSES[id], 'wall', { get: () => backstein, set() {}, enumerable: true });
  dunkleZiegel = createDarkTiles(tools);
  addBlumenbergplatz(tools, facades, { brick: backstein, darkTiles: dunkleZiegel, slateRoof });
  HAND = Object.fromEntries(Object.entries(facades).map(([key, facade]) => [key, formerFacade(facade)]));
}
