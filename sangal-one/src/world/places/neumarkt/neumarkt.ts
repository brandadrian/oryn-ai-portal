import type { Object3D } from 'three';
import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import { BodyCollector } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { SignSheet } from '../../building-kit/sign-sheet';
import type { Context } from '../../rendering/canvas-texture';
import { bodyShapes } from '../body-shapes';
import type { MeasuredTile } from '../measured-tile';
import { lowerTrees, paintNeumarktGround } from './ground-paint';
import { drawGroundFloors, type HeightOnTile } from './ground-floors';
import { createNeumarktMaterials, type NeumarktMaterials } from './pictures';
import type { DrawProp, PropSite } from './prop-site';
import { fountain, parkingPavilion, posterColumn, stele, stopPost, type PropLabels } from './square-props';
import { seatsAround } from '../../../domain/people/beer-garden';
import { bicycle, bin, bowlPlanter, cafeTable, letterBox, lightMast, slatBench } from './street-props';
import { drawAdvertisingBoard, drawLetters } from './wall-signs';
import { drawRoofs, drawWall, readWalls } from './walls';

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
  readonly #materials: NeumarktMaterials;
  readonly #props: ReturnType<typeof createProps>;

  constructor(place: NeumarktContent) {
    this.#place = place;
    this.#materials = createNeumarktMaterials(place.facade);
    this.#props = createProps(place.labels);
  }

  draw(tools: PlaceTools, { tile, group, batch, heightOnTile }: NeumarktTile): void {
    const place = this.#place;
    const sheet = this.#sheet;
    for (const building of place.buildings) {
      for (const wall of readWalls(tile, building))
        drawWall(batch, this.#materials, wall, place.facade.lineColor);
      drawRoofs(batch, this.#materials.roof, tile, building.houseId);
    }
    const allWalls = place.buildings.flatMap((building) => readWalls(tile, building));
    drawGroundFloors({ tools, batch, sheet, heightOnTile, place }, allWalls);
    for (const letters of place.letters) drawLetters(batch, sheet, allWalls, letters);
    place.advertisingBoards.forEach((board, index) => {
      drawAdvertisingBoard(batch, sheet, allWalls, [board, index]);
    });
    this.#drawProps(tools, tile, group, { batch, sheet, groundAt: tools.groundAt });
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
