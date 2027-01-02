import type { Object3D } from 'three';
import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import { BodyCollector } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import { showNearby, type HouseCity } from '../../building-kit/nearby-details';
import type { PlaceTools } from '../../building-kit/place-tools';
import { SignSheet } from '../../building-kit/sign-sheet';
import { createRandomFor } from '../../../shared/random';
import type { Point } from '../../../shared/geometry';
import type { Context } from '../../rendering/canvas-texture';
import { bodyShapes } from '../body-shapes';
import type { MeasuredTile } from '../measured-tile';
import { createFacadeMaterials } from './facade-materials';
import type { BuildingSite } from './front';
import { lowerTrees, paintNeumarktGround } from './ground-paint';
import { drawGroundFloors, type HeightOnTile } from './ground-floors';
import { drawRoofBox, drawRoofDetail, drawRoofs } from './roofs';
import type { DrawProp, PropSite } from './prop-site';
import { fountain, parkingPavilion, posterColumn, stele, stopPost, type PropLabels } from './square-props';
import { seatsAround } from '../../../domain/people/beer-garden';
import { bicycle, bin, bowlPlanter, cafeTable, letterBox, lightMast, slatBench } from './street-props';
import { drawAdvertisingBoard, drawLetters } from './wall-signs';
import { drawTowerWall } from './tower';
import { isRoofBox, isTower, readWalls, type NeumarktWall } from './walls';

export const NEUMARKT_TILE = '-1,3';
const SHEET_PX = 2048;

/** What the Neumarkt needs from the tile it stands on */
export interface NeumarktTile {
  tile: MeasuredTile;
  group: Object3D;
  batch: CityBatch;
  heightOnTile: HeightOnTile;
}

const createProps = (labels: PropLabels): Record<NeumarktContent['props'][number]['type'], DrawProp> => ({
  bowlPlanter,
  slatBench,
  cafeTable,
  lightMast,
  posterColumn: posterColumn(labels),
  letterBox: letterBox(labels),
  bin,
  bicycle,
  parkingPavilion: parkingPavilion(labels),
  fountain,
  stele,
  stopPost: stopPost(labels),
});

const middleOf = (walls: readonly NeumarktWall[]): Point => ({
  x: walls.reduce((sum, wall) => sum + wall.x1, 0) / walls.length,
  z: walls.reduce((sum, wall) => sum + wall.z1, 0) / walls.length,
});

/** Storeys above the shops, machine rooms and the roofs */
export function drawBuilding(site: BuildingSite, tile: MeasuredTile): void {
  for (const wall of site.walls)
    if (isRoofBox(wall)) drawRoofBox(site, wall);
    else if (isTower(wall)) drawTowerWall(site, wall, wall.isOnGround ? wall.podiumTop : wall.base);
  drawRoofs(site.batch, site.materials.roof, tile, site.houseId);
}

/** Two chairs, one on each side of the table, see `cafeTable` */
function serve(tools: PlaceTools, { x, z, turn }: { x: number; z: number; turn: number }): void {
  tools.addServedTable({ x, z, seats: seatsAround([x, z], turn + Math.PI / 2, 2, 0.7) });
}

/**
 * Neumarkt: shopping centre Neumarkt 1 to 5, Vadianplatz with the fountain and the bus stop Bleicheli.
 * The pictures are painted at once, the buildings when the tile is drawn. The walls come from the survey in the tile.
 */
export class Neumarkt {
  readonly #place: NeumarktContent;
  readonly #sheet = new SignSheet(SHEET_PX, SHEET_PX);
  readonly #city: HouseCity;
  readonly #props: ReturnType<typeof createProps>;

  constructor(place: NeumarktContent, city: HouseCity) {
    this.#place = place;
    this.#city = city;
    this.#props = createProps(place.labels);
  }

  draw(tools: PlaceTools, { tile, group, batch, heightOnTile }: NeumarktTile): void {
    const place = this.#place;
    const sheet = this.#sheet;
    this.#withSites({ tile, group, batch }, [], (sites) => {
      for (const site of sites) drawBuilding(site, tile);
      for (const detail of place.roofDetails) drawRoofDetail(batch, detail, place.roofTurn);
      drawGroundFloors({ tools, sheet, heightOnTile, place }, sites);
    });
    const allWalls = place.buildings.flatMap((building) => readWalls(tile, building));
    for (const letters of place.letters) drawLetters(batch, sheet, allWalls, letters);
    place.advertisingBoards.forEach((board, index) => {
      drawAdvertisingBoard(batch, sheet, allWalls, [board, index]);
    });
    this.#drawProps(tools, tile, group, { batch, sheet, groundAt: tools.groundAt });
  }

  /** Opens a batch for the fine details of each building, then draws all of them together */
  #withSites(
    view: Pick<NeumarktTile, 'tile' | 'group' | 'batch'>,
    sites: readonly BuildingSite[],
    draw: (sites: readonly BuildingSite[]) => void,
  ): void {
    const building = this.#place.buildings[sites.length];
    if (!building) {
      draw(sites);
      return;
    }
    const { houseId, facade: look } = building;
    const facade = this.#place.facades[look];
    if (!facade) throw new Error(`The Neumarkt has no facade "${look}"`);
    const walls = readWalls(view.tile, building);
    const near = this.#city.collect(`${view.tile.key}/neumarkt-${houseId}`, (_, details) => {
      const site = {
        ...{ batch: view.batch, near: details, houseId, facade, walls },
        ...{ materials: createFacadeMaterials(facade), random: createRandomFor(houseId) },
      };
      this.#withSites(view, [...sites, site], draw);
    });
    view.group.add(showNearby(near, middleOf(walls), this.#city.detailDistance));
  }

  #drawProps(tools: PlaceTools, tile: MeasuredTile, group: Object3D, site: PropSite): void {
    const body = new BodyCollector(bodyShapes());
    for (const prop of this.#place.props) {
      body.moveTo([prop.x, tools.groundAt(prop.x, prop.z), prop.z], prop.turn);
      const radius = this.#props[prop.type](body, prop, site);
      if (prop.type === 'cafeTable') serve(tools, prop);
      if (radius) tile.trunks.push([prop.x, prop.z, radius]);
    }
    body.addTo(group, tools.kit.materials.painted);
  }

  lowerTrees(tile: MeasuredTile): void {
    lowerTrees(tile, this.#place.loweredTrees);
  }

  paintGround(tile: MeasuredTile, context: Context, isAboveStreets: boolean): void {
    paintNeumarktGround(tile, context, isAboveStreets, this.#place);
  }
}
