// The football ground in Winkeln with the shopping arena in its base: the measured house is hidden,
// the stadium is rebuilt on the same ground plan and can be walked into up to the pitch.
import type { Group } from 'three';
import type { StadiumContent } from '../../../content/schemas/stadium';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { drawMeasuredRoof } from '../place-kit/measured-walls';
import { ColoredFaces } from '../place-kit/colored-faces';
import { Bowl } from './bowl';
import { drawBenches, drawBoards, drawCornerFlags, drawGoals, drawPitch } from './pitch';
import { addAnnexLevels } from './annex-plan';
import { addAnnexSolids, addPylonSolid, drawAnnexes, drawPylon, drawShopSigns } from './forecourt';
import { changeSolids, flatten, type Grid, type StadiumTile } from './ground';
import { createStadiumMaterials, type StadiumMaterials } from './materials';
import { createPlan, type Plan } from './plan';
import { drawFloods, drawRoofLetters, drawScreens } from './roof-top';
import { drawSquad, type SquadShapes } from './squad';
import { drawStands } from './stands';
import { drawEdgeLamps, drawStructure } from './structure';
import { addTerraceLevels, addTerraceSolids, drawTerrace } from './terrace';
import { addFootbridgeLevels } from './footbridge-plan';
import { drawFootbridges } from './footbridges';
import type { LevelMap } from '../../../domain/levels/level-map';
import { drawFurnitureHall } from './furniture-hall';
import { drawWestcenter } from './westcenter';
import type { Random } from '../../../shared/random';

export { HOUSE } from './ground';
export { WESTCENTER } from './westcenter';
export { FURNITURE_HALL } from './furniture-hall';
export { levelTerraceGround, paintTerraceGround, removeWaysAtDeck } from './terrace-ground';

/** Tiles of the districts the stadium stands on; it is built with the first one */
export const STADIUM_TILES = ['-26,11', '-26,10', '-25,10', '-25,11'];
const BUILD_TILE = '-26,11';
const HALL_TILE = '-25,10';
/** Halls with roofs of sheet metal, by their tile */
export const METAL_ROOFS: Record<string, readonly string[]> = {
  '-26,11': ['317513237'],
  '-27,12': ['392992041', '392992042', '392992038'],
};
const METAL_COLOR = 0xa3a5a8;
const METAL_PICTURE_M = 5;

/** What the stadium needs from the running city around it */
export interface StadiumCity {
  grid: () => Grid;
  squad: () => SquadShapes;
  randomFor: (id: number) => Random;
}

export class Stadium {
  readonly #plan: Plan = createPlan();
  #materials: StadiumMaterials | null = null;

  constructor(
    private readonly city: StadiumCity,
    private readonly content: StadiumContent,
  ) {}

  /** Makes the terrace and the footbridges passable, once for the whole game */
  addLevels(levels: LevelMap): void {
    addTerraceLevels(levels, this.#plan);
    addFootbridgeLevels(levels);
    addAnnexLevels(levels);
  }

  /** Called for every tile of the stadium */
  draw(tools: PlaceTools, batch: CityBatch, tile: StadiumTile, group: Group): void {
    flatten(tile, this.city.grid());
    const plan = this.#plan;
    const isMain = (i: number): boolean =>
      (plan.outline[i]?.[1] ?? 0) < -62 && (plan.outline[(i + 1) % plan.count]?.[1] ?? 0) < -62;
    changeSolids(tile, plan, isMain);
    addTerraceSolids(tile, plan);
    addPylonSolid(tile);
    addAnnexSolids(tile);
    if (tile.key === BUILD_TILE) this.#build(tools, batch, tile, group);
    if (tile.key === HALL_TILE) {
      const faces = new ColoredFaces();
      drawFurnitureHall(tile, { batch, faces, materials: this.#materialsFor(tools) });
      faces.addTo(group);
    }
  }

  /** Halls south of the street have roofs of sheet metal, not of bricks */
  drawMetalRoofs(tools: PlaceTools, tile: StadiumTile, group: Group): void {
    const { roofM } = this.#materialsFor(tools);
    const faces = new ColoredFaces();
    const ids = METAL_ROOFS[tile.key] ?? [];
    // Halls with several parts are several houses with the same number
    for (const house of tile.houses.filter(({ id }) => ids.includes(id)))
      drawMeasuredRoof(tile, house, faces, () => [roofM, METAL_COLOR, METAL_PICTURE_M]);
    faces.addTo(group);
  }

  #materialsFor(tools: PlaceTools): StadiumMaterials {
    this.#materials ??= createStadiumMaterials(
      tools.random,
      () => tools.kit.plasters.get(12, false),
      this.content,
    );
    return this.#materials;
  }

  #build(tools: PlaceTools, batch: CityBatch, tile: StadiumTile, group: Group): void {
    const materials = this.#materialsFor(tools);
    const faces = new ColoredFaces();
    const bowl = new Bowl(tools, batch, faces, this.#plan, materials);
    drawStands(bowl);
    drawStructure(bowl);
    drawTerrace(bowl);
    drawFootbridges(bowl);
    const lamps = new ColoredFaces();
    drawEdgeLamps(bowl, lamps);
    drawFloods(bowl, lamps);
    lamps.addTo(group, false);
    drawRoofLetters(bowl);
    drawShopSigns(bowl);
    drawPylon(bowl);
    drawWestcenter(tile, { batch, faces, materials });
    drawAnnexes(bowl);
    faces.addTo(group);
    this.#drawInside(bowl, tile, group);
    drawSquad(group, this.city.squad(), this.city.randomFor(1879));
  }

  /** Pitch, goals, boards, benches, flags and video walls */
  #drawInside(bowl: Bowl, tile: StadiumTile, group: Group): void {
    const pitch = new ColoredFaces();
    drawPitch(bowl, pitch);
    pitch.addTo(group, false);
    const goals = new ColoredFaces();
    drawGoals(bowl, goals);
    drawBoards(bowl, goals, tile);
    goals.addTo(group);
    drawBenches(bowl);
    drawCornerFlags(bowl);
    const screens = new ColoredFaces();
    drawScreens(bowl, screens);
    screens.addTo(group, false);
  }
}
