import type { Object3D } from 'three';
import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import { BodyCollector } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { bodyShapes } from '../body-shapes';
import type { MeasuredCity } from '../measured-walls';
import { drawGardenFence, drawRestaurantSign, drawTurrets } from './corner-pieces';
import { createGrass, createGroundMaterials, createWords } from './ground-materials';
import { GroundPainter, LEVELS } from './ground-painter';
import type { HouseSite } from './house-walls';
import { Levels } from './levels';
import { drawMarkings } from './markings';
import { drawLongBuilding, drawLowerGraben, drawTerraceHouse } from './neighbours';
import { drawPalace } from './palace';
import {
  drawGrass,
  drawPavement,
  lowerGroundNearWalls,
  readAsphalt,
  removeOldStreet,
  type CityGround,
} from './paving';
import { drawRailCut } from './rail-cut';
import { drawSignposts } from './signposts';
import { drawBusStop, drawStreetFurniture, drawTrolleyWires } from './street-furniture';
import type { StreetSite } from './street-site';
import { drawTrafficLights } from './traffic-lights';
import { createWallMaterials, drawMainRoadWall } from './walls';

/** What the square needs from the city around it */
export interface SquareSurroundings {
  city: MeasuredCity;
  ground: CityGround;
  /** Where the collected bodies go */
  scene: Object3D;
}

/** Ground: asphalt, pavements, grass and markings. The order of the pictures keeps the shared random numbers. */
function drawGround(
  tools: PlaceTools,
  batch: CityBatch,
  { ground }: SquareSurroundings,
  place: BlumenbergplatzContent,
  levels: Levels,
): GroundPainter {
  const base = createGroundMaterials(tools.random);
  const materials = { ...base, words: createWords(), grass: createGrass(tools.surfaces) };
  const painter = new GroundPainter(batch, materials);
  const asphalt = readAsphalt(levels, place.asphalt);
  for (const outline of asphalt) painter.area(materials.asphalt, outline, LEVELS.asphalt);
  removeOldStreet(batch, ground.street, asphalt);
  lowerGroundNearWalls(ground, levels, asphalt);
  drawPavement(painter, place.pavement);
  drawGrass(painter, place.grass);
  drawMarkings(painter, place.markings);
  return painter;
}

function drawHouses(site: HouseSite, { houses, gardenFence }: BlumenbergplatzContent): void {
  drawPalace(site, houses.palace);
  drawLongBuilding(site, houses.longBuilding);
  drawTerraceHouse(site, houses.terrace);
  drawLowerGraben(site, houses.lowerGraben.houseId);
  drawTurrets(site, houses.lowerGraben.towers);
  drawRestaurantSign(site, houses.restaurant);
  drawGardenFence(site, gardenFence);
}

/**
 * Blumenbergplatz: crossing with markings and islands, traffic lights, signposts, bus stop, trolley wires,
 * walls, rail cut, the Palace and the neighbouring houses. Returns the ground with the level areas at the walls.
 */
export function drawBlumenbergplatz(
  tools: PlaceTools,
  batch: CityBatch,
  surroundings: SquareSurroundings,
  place: BlumenbergplatzContent,
): Levels {
  const levels = new Levels(tools.groundAt, place);
  const painter = drawGround(tools, batch, surroundings, place, levels);
  const site: StreetSite = { tools, batch, body: new BodyCollector(bodyShapes()), groundAt: levels.groundAt };
  drawTrafficLights(site, place);
  drawSignposts(site, place);
  drawTrolleyWires(site, place.trolleyWire);
  drawBusStop(site, place.busStop);
  drawStreetFurniture(site, place);
  const walls = createWallMaterials(tools.kit, tools.random);
  drawMainRoadWall(site, levels, walls.rubble, place.mainRoadWall.stairs);
  drawRailCut({ site, painter, levels, walls, railCut: place.railCut }, tools.random);
  site.body.addTo(surroundings.scene, tools.kit.materials.painted);
  drawHouses(
    {
      tools: { ...tools, groundAt: levels.groundAt },
      batch,
      city: surroundings.city,
      scene: surroundings.scene,
    },
    place,
  );
  return levels;
}
