// SANGAL ONE · Furniture of the streets, and then everything that was collected is put onto the ground. See world/city/furniture/
import { drawBicycle } from '../../world/city/furniture/bicycle';
import { drawMarketStall } from '../../world/city/furniture/market-stall';
import {
  drawBanner,
  drawMeasuredFurniture,
  drawPavilion,
  drawShoppingStreet,
  readCafeTable,
} from '../../world/city/furniture/old-town-furniture';
import {
  createBasin,
  createUmbrella,
  drawBench,
  drawCafeTable,
  drawFountain,
  drawPlanter,
} from '../../world/city/furniture/street-furniture';
import { addOldTownMeshes } from '../../world/city/old-town-meshes';
import { plantOldTownTrees } from '../../world/city/trees';
import { content, measured } from '../core/loaded-data.js';
import { awning, produce } from '../core/parts.js';
import { S, abbeyPaving, cube, grass, street } from '../core/renderer.js';
import { game } from '../core/state.js';
import { buildFacades, shopGlass } from './facades.js';
import { marketFurniture } from './old-town/market.js';
import { placeTools } from './place-tools.js';
import { footprint } from './terrain.js';
import { leafMat } from './trees.js';

export let umbrella;
export const terrasse = (x, z, hasShade = true, color = 0xfff7df, isDark = false) =>
  drawCafeTable(game.batch, placeTools(), umbrella, {
    at: [x, z],
    umbrella: hasShade ? color : undefined,
    isDark,
  });
export const cycle = (x, z, turn) => drawBicycle(game.batch, cube, [x, z, turn]);
export const stall = (x, z, turn, goods, color) =>
  drawMarketStall(game.batch, placeTools().addObstacle, {
    at: [x, z, turn],
    goods,
    color,
    goodsMaterial: produce,
    awning,
  });

// The order has to stay, because all things share one sequence of random numbers
export function setup() {
  const { batch } = game;
  const tools = placeTools();
  const furniture = content.oldTownFurniture;
  const basin = createBasin();
  umbrella = createUmbrella();
  drawBanner(batch, furniture.banner);
  for (const { at, scale } of furniture.fountains) drawFountain(batch, basin, at, scale);
  for (const place of furniture.benches) drawBench(batch, place);
  plantOldTownTrees(S, measured.trees, leafMat, tools);
  for (const table of furniture.cafeTables) drawCafeTable(batch, tools, umbrella, readCafeTable(table));
  for (const place of furniture.planters) drawPlanter(batch, tools, place);
  drawPavilion(batch, shopGlass, furniture.pavilion);
  for (const place of furniture.bicycles) cycle(...place);
  drawShoppingStreet(batch, tools, umbrella, furniture.shoppingStreet);
  drawMeasuredFurniture(batch, tools, basin, measured, {
    isHouse: footprint,
    large: furniture.fountains,
  });
  marketFurniture();
  buildFacades();
  addOldTownMeshes(S, batch, game.ground, [street, grass, abbeyPaving]);
}
