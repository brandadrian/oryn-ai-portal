// Houses at the market square and the Bohl. Descriptions: content/2027/market-square.json, surfaces: world/places/old-town/market-square/
import type { MeshStandardMaterial } from 'three';
import {
  createBrick,
  createDarkTiles,
  createMarketMaterials,
  type MarketMaterials,
} from '../../../../world/places/old-town/market-square/market-materials';
import {
  addBlumenbergplatz,
  createOwnFacades,
  type OwnFacades,
} from '../../../../world/places/old-town/market-square/own-facades';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export let materials: MarketMaterials;
export let darkTiles: MeshStandardMaterial;
/** Houses with their own surfaces or facades */
export let ownFacades: OwnFacades;

const BRICK_HOUSES = ['396544239', '396544235'];

export function setup(): void {
  const tools = parts.placeTools.placeTools();
  parts.houses.addHouses(content.marketSquare);
  materials = createMarketMaterials(tools);
  ownFacades = createOwnFacades(tools, materials);
  const brick = createBrick(tools);
  for (const id of BRICK_HOUSES) {
    const house = parts.houses.HOUSES[id];
    if (house) house.wall = brick;
  }
  darkTiles = createDarkTiles(tools);
  addBlumenbergplatz(tools, ownFacades, { brick, darkTiles, slateRoof: materials.slateRoof });
}
