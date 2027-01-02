// Furniture of the streets, and then everything that was collected is put onto the ground. See world/city/furniture/
import { InstancedMesh, MeshStandardMaterial, type BufferGeometry, type Material } from 'three';
import { drawBicycle } from '../../../world/city/furniture/bicycle';
import {
  drawBanner,
  drawMeasuredFurniture,
  drawPavilion,
  drawShoppingStreet,
  readCafeTable,
} from '../../../world/city/furniture/old-town-furniture';
import {
  createBasin,
  createUmbrella,
  drawBench,
  drawCafeTable,
  drawFountain,
  drawPlanter,
} from '../../../world/city/furniture/street-furniture';
import { drawStreetThings } from '../../../world/city/furniture/street-things';
import { addOldTownMeshes } from '../../../world/city/old-town-meshes';
import { plantOldTownTrees } from '../../../world/city/trees';
import { content, measured } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Body of all umbrellas */
export let umbrella: BufferGeometry;

/** Benches, bins and signs are less than two points high from here on */
const SMALL_THINGS_M = 200;

/** The cells of trees around the Marktplatz show the sample of the finer leaves (FR-104) */
const LEAF_SAMPLE = { x: -151, z: -153, radius: 120 };
const leavesAt = (x: number, z: number): Material =>
  Math.hypot(x - LEAF_SAMPLE.x, z - LEAF_SAMPLE.z) < LEAF_SAMPLE.radius
    ? parts.trees.fineLeaves
    : parts.trees.leafMat;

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
  plantOldTownTrees(scene, measured.trees, leavesAt, tools, parts.facades.byDistance);
  for (const table of furniture.cafeTables) drawCafeTable(batch, tools, umbrella, readCafeTable(table));
  for (const place of furniture.planters) drawPlanter(batch, tools, place);
  const [glass] = tools.kit.materials.shopWindows;
  if (glass) drawPavilion(batch, glass, furniture.pavilion);
  for (const place of furniture.bicycles) drawBicycle(batch, cube, place);
  drawShoppingStreet(batch, tools, umbrella, furniture.shoppingStreet);
  drawMeasuredFurniture(batch, tools, basin, measured, {
    isHouse: parts.terrain.footprint,
    large: furniture.fountains,
  });
  parts.market.marketFurniture();
  const lines = content.buses.lines;
  const colorOf = (line: string) => lines.find(({ ref }) => ref === line)?.colour ?? '#c9ced4';
  const things = drawStreetThings(content.streetThings, tools, colorOf);
  for (const mesh of things.children)
    if (mesh instanceof InstancedMesh)
      parts.facades.byDistance.add(mesh, mesh.boundingSphere, { to: SMALL_THINGS_M });
  scene.add(things);
  parts.facades.buildFacades();
  addOldTownMeshes(scene, batch, game.ground, [street, grass, abbeyPaving], (material, positions) => {
    // The paving of the abbey lies below its lawns
    if (material !== abbeyPaving) parts.grass.rememberFlatPart({ positions, isMeadow: material === grass });
    if (material instanceof MeshStandardMaterial) parts.districtBuild.withGrit(material);
  });
}
