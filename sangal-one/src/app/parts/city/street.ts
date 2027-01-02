// Furniture of the streets, and then everything that was collected is put onto the ground. See world/city/furniture/
import { MeshStandardMaterial, type BufferGeometry } from 'three';
import { drawBicycle } from '../../../world/city/furniture/bicycle';
import {
  drawBanner,
  drawMeasuredFurniture,
  drawPavilion,
  drawShoppingStreet,
} from '../../../world/city/furniture/old-town-furniture';
import {
  createBasin,
  createUmbrella,
  drawBench,
  drawFountain,
  drawPlanter,
} from '../../../world/city/furniture/street-furniture';
import { addOldTownMeshes } from '../../../world/city/old-town-meshes';
import { plantOldTownTrees } from '../../../world/city/trees';
import { gardenTables } from '../../../domain/people/beer-garden';
import { content, measured } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';
import { drawOldTownSigns } from './signs';
import { drawOldTownThings } from './street-things';

/** The chairs stay outside of it, otherwise their guests count as built over */
const TABLE_ROOM_M = 0.5;

/** Body of all umbrellas */
export let umbrella: BufferGeometry;

/** The order has to stay, because all things share one sequence of random numbers. */
export function setup(): void {
  const { batch } = game;
  const { S: scene, cube, street, grass, abbeyPaving } = parts.renderer;
  const tools = parts.placeTools.placeTools();
  const furniture = content.oldTownFurniture;
  const basin = createBasin();
  umbrella = createUmbrella();
  drawBanner(batch, furniture.banner);
  for (const { at, scale } of furniture.fountains) drawFountain(batch, basin, at, scale);
  for (const place of furniture.benches) drawBench(batch, place);
  plantOldTownTrees(
    scene,
    measured.trees,
    { leaves: parts.trees.leafMat, bark: parts.trees.bark },
    tools,
    parts.facades.byDistance,
  );
  for (const place of furniture.planters) drawPlanter(batch, tools, place);
  const [glass] = tools.kit.materials.shopWindows;
  if (glass) drawPavilion(batch, glass, furniture.pavilion);
  for (const place of furniture.bicycles) drawBicycle(batch, cube, place);
  drawShoppingStreet(batch, tools, furniture.shoppingStreet);
  drawMeasuredFurniture(batch, tools, basin, measured, {
    isHouse: parts.terrain.footprint,
    large: furniture.fountains,
  });
  for (const table of content.beerGardens.gardens.flatMap(gardenTables))
    tools.addObstacle(table, TABLE_ROOM_M);
  parts.market.marketFurniture();
  drawOldTownSigns(scene, tools);
  drawOldTownThings(scene, tools);
  parts.facades.buildFacades();
  addOldTownMeshes(scene, batch, game.ground, [street, grass, abbeyPaving], (material, positions) => {
    // The paving of the abbey lies below its lawns
    if (material !== abbeyPaving) parts.grass.rememberFlatPart({ positions, isMeadow: material === grass });
    if (material instanceof MeshStandardMaterial) parts.districtBuild.withGrit(material);
  });
}
