import type { Object3D } from 'three';
import type { KioskContent } from '../../../content/schemas/dreiweieren';
import type { SouthContent } from '../../../content/schemas/south';
import { colorNumber } from '../../building-kit/wall-frame';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { createBathPictures, type BathPictures } from './bath-pictures';
import { drawBathingSpot, drawReeds } from './bathing';
import { drawChurch } from './church';
import { createChurchMaterials, type ChurchMaterials } from './church-materials';
import { drawEastBath } from './east-bath';
import { Labels } from './labels';
import { changeForest, drawWalks, paintMeadows } from './landscape';
import { createSouthMaterials, type SouthMaterials } from './materials';
import { placeAt, type SouthSite } from './site';
import type { QuarterHouses, RandomFor, SouthTile, SouthWater } from './south-tile';
import { drawStation } from './station';
import { createStationMaterials, type StationMaterials } from './station-materials';
import { drawMilkHouse } from './milk-house';
import { drawStoreHouse } from './store-house';
import {
  createAsphalt,
  createPaver,
  dressVillage,
  drawChurchSquare,
  toQuarterLook,
  type VillageMaterials,
} from './village';
import { drawWestBath } from './west-bath';
import { drawWomenBath } from './women-bath';
import type { Context } from '../../rendering/canvas-texture';

const CHURCH_TILE = '3,6';
const STATION_TILE = '2,4';
/** Ponds above this level have natural shores with reeds */
const REED_LEVEL_M = 103;
const BATH_LEVEL_M = 101;

/** What the south needs from the city around it */
export interface SouthCity {
  water: SouthWater;
  quarterHouses: QuarterHouses;
  randomFor: RandomFor;
}

/** Surfaces and letters of the south, painted once in setup; the Mühlegg uses them too */
export class South {
  readonly labels = new Labels();
  readonly materials: SouthMaterials;
  readonly boards;
  readonly flatTiles;
  readonly #bathPictures: BathPictures;
  readonly #village: VillageMaterials;
  readonly #church: ChurchMaterials;
  readonly #station: StationMaterials;

  constructor(
    tools: PlaceTools,
    private readonly city: SouthCity,
    private readonly content: SouthContent,
    private readonly kiosk: KioskContent,
  ) {
    const { random } = tools;
    [this.materials, this.boards, this.flatTiles] = createSouthMaterials(random);
    this.#bathPictures = createBathPictures(random, content.signs);
    const paver = createPaver(random);
    this.#church = createChurchMaterials(random);
    // Louvres of the church tower in the form of the round arched windows
    const [arch] = tools.kit.parts.arch;
    tools.kit.parts.schall = [arch, this.#church.louver];
    this.#village = { paver, asphalt: createAsphalt(random) };
    const [first, second] = content.signs.kiosk;
    this.#station = createStationMaterials(random, [first, second]);
  }

  /** Measured houses that are drawn by hand or get their own look */
  changeHouses(): void {
    const { quarterHouses } = this.city;
    for (const id of this.content.hiddenHouses) quarterHouses[id] = { hide: true };
    for (const [id, look] of Object.entries(this.content.houseLooks)) quarterHouses[id] = toQuarterLook(look);
  }

  changeTile(tile: SouthTile): void {
    changeForest(tile, this.city.randomFor);
  }

  dressTile(tile: SouthTile): void {
    if (this.content.village.tiles.includes(tile.key))
      dressVillage(tile, this.content.village, this.city.quarterHouses, this.city.randomFor);
  }

  paintGround(tile: SouthTile, context: Context): void {
    paintMeadows(context, tile, this.content.bathing.meadows, this.city.randomFor);
  }

  get bathingTiles(): string[] {
    return Object.keys(this.content.bathing.spots);
  }

  #site(tools: PlaceTools, batch: CityBatch, tile: SouthTile): SouthSite {
    return { tools, batch, tile, water: this.city.water, materials: this.materials, labels: this.labels };
  }

  /** Bathing spots of a tile with the baths and buildings around the ponds */
  drawPonds(tools: PlaceTools, batch: CityBatch, tile: SouthTile): void {
    const site = this.#site(tools, batch, tile);
    const colors = this.content.bathing.towelColors.map(colorNumber);
    const done: [number, number][] = [];
    for (const spot of this.content.bathing.spots[tile.key] ?? []) {
      const shore = drawBathingSpot(site, spot, colors);
      if (shore) done.push([shore.x, shore.z]);
    }
    this.#drawBuildings(site);
    for (const water of tile.water ?? []) if (water.level > REED_LEVEL_M) drawReeds(site, water, 9, done);
  }

  #drawBuildings(site: SouthSite): void {
    const { signs } = this.content;
    const key = site.tile.key;
    if (key === '4,4') {
      drawWestBath(site, this.#bathPictures, signs.firstAid);
      drawWalks(site, BATH_LEVEL_M);
      drawWaterPolo(site);
    }
    if (key === '5,3') {
      drawEastBath(site, signs.changingRooms);
      drawWalks(site, BATH_LEVEL_M);
      drawStoreHouse(site, this.#bathPictures);
      drawMilkHouse(site, this.kiosk);
    }
    if (key === '5,4') drawWalks(site, BATH_LEVEL_M);
    if (key === '7,3') drawWomenBath(site, signs.womenBath);
  }

  drawChurchHill(tools: PlaceTools, batch: CityBatch, tile: SouthTile, group: Object3D): void {
    const site = this.#site(tools, batch, tile);
    drawChurch(site, this.#church, group, this.content.signs.street);
    drawChurchSquare(site, this.#village);
  }

  drawUpperStation(tools: PlaceTools, batch: CityBatch, tile: SouthTile): void {
    drawStation(this.#site(tools, batch, tile), {
      materials: this.#station,
      asphalt: this.#village.asphalt,
      signs: this.content.signs,
    });
  }

  static readonly CHURCH_TILE = CHURCH_TILE;
  static readonly STATION_TILE = STATION_TILE;
}

/** Field for water polo: lines with floats and two goals */
function drawWaterPolo(site: SouthSite): void {
  const place2 = placeAt(site, 560, 455, 0.42);
  for (const sign of [-1, 1]) {
    place2.box([0, 101.05, sign * 6], [24, 0.09, 0.09], 0xd23b32);
    place2.box([sign * 12, 101.05, 0], [0.09, 0.09, 12], 0xd23b32);
    for (let along = -10; along < 12; along += 4)
      place2.box([along, 101.07, sign * 6], [1.4, 0.12, 0.12], 0xf0f0ea);
    for (const deep of [-1.5, 1.5]) place2.box([sign * 11.6, 101.5, deep], [0.08, 1, 0.08], 0xf0f0ea);
    place2.box([sign * 11.6, 102, 0], [0.08, 0.08, 3.1], 0xf0f0ea);
  }
}
