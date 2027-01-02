import type { BufferGeometry, MeshStandardMaterial, Object3D } from 'three';
import type { LoungeContent } from '../../../content/schemas/lounge';
import type { CityBatch } from '../../building-kit/city-batch';
import { showNearby } from '../../building-kit/nearby-details';
import type { PlaceTools } from '../../building-kit/place-tools';
import { addMesh } from '../../rendering/meshes';
import { drawBuildings } from './buildings';
import { drawFloor, type FloorPictures } from './floor';
import { drawFurniture } from './furniture';
import { drawLights } from './lights';
import { BankLetters, createFloorColor, createMarking } from './markings';
import {
  createBicycleBoard,
  createBulb,
  createInfoBoard,
  createPosters,
  createSquareSign,
  createWater,
} from './pictures';
import type { LoungeSite, LoungeSurroundings, LoungeTile } from './site';
import { SoftMesh } from './soft-mesh';
import { drawBoard, drawBollardsAndBins, drawCarWheels, drawPosterColumn, drawTables } from './street-things';
import { createLoungeSurfaces, type LoungeSurfaces } from './surfaces';
import { drawTrees } from './trees';

/** Distances for the fine details of the houses are measured from here */
const CENTRE = { x: -285, z: 312 };

interface LoungePictures {
  floor: FloorPictures;
  posters: MeshStandardMaterial;
  water: MeshStandardMaterial;
  bulb: BufferGeometry;
}

interface Boards {
  square: MeshStandardMaterial;
  info: MeshStandardMaterial;
  bicycle: MeshStandardMaterial;
}

/**
 * Red square (Stadtlounge) in the Bleicheli: red rubber floor over streets and furniture, lamps on ropes, houses of Raiffeisen.
 * The pictures are painted when it is created, in the order of the former script, the place when its tile is drawn.
 */
export class Lounge {
  readonly #place: LoungeContent;
  readonly #surfaces: LoungeSurfaces;
  readonly #pictures: LoungePictures;
  readonly #letters = new BankLetters();
  readonly #columnColors = new Map<number, MeshStandardMaterial>();
  #boards: Boards | undefined;

  constructor(place: LoungeContent, tools: PlaceTools) {
    this.#place = place;
    this.#surfaces = createLoungeSurfaces(tools.random, tools.kit);
    const floor: FloorPictures = {
      bicycle: createMarking('#f5efe8', false),
      car: createMarking('#e6bf3c', true),
      yellow: createFloorColor(0xe3b93a),
      stoneBand: createFloorColor(0x8e9696),
    };
    const posters = createPosters(place.posterWords);
    this.#pictures = { floor, posters, water: createWater(tools.random), bulb: createBulb() };
  }

  /** The boards are painted after everything else, as before */
  paintBoards(): void {
    const place = this.#place;
    this.#boards = {
      square: createSquareSign(place.squareSign),
      info: createInfoBoard(place.infoBoard),
      bicycle: createBicycleBoard(place.bicycleBoard),
    };
  }

  draw(
    tools: PlaceTools,
    surroundings: LoungeSurroundings,
    [tile, group, batch]: [LoungeTile, Object3D, CityBatch],
  ): void {
    const near = surroundings.collect(`${tile.key}/lounge-fein`, (_, details) => {
      this.#drawAll({
        ...{ tools, batch, near: details, group, tile, surroundings, mesh: new SoftMesh() },
        ...{ place: this.#place, surfaces: this.#surfaces },
        addObstacle: (x, z, radius) => tile.trunks.push([x, z, radius]),
      });
    });
    group.add(showNearby(near, CENTRE, surroundings.detailDistance));
  }

  #drawAll(site: LoungeSite): void {
    const pictures = this.#pictures;
    drawFloor(site, pictures.floor);
    drawFurniture(site, pictures.water);
    drawCarWheels(site);
    drawTrees(site);
    addMesh(site.group, site.mesh.createGeometry(), this.#surfaces.furniture);
    drawLights(site, [pictures.bulb, this.#surfaces.skin]);
    drawPosterColumn(site, pictures.posters, this.#columnColors);
    this.#drawStreetThings(site);
    drawBuildings(site, this.#letters);
  }

  #drawStreetThings(site: LoungeSite): void {
    const boards = this.#boards ?? (this.paintBoards(), this.#boards);
    if (!boards) return;
    const place = this.#place;
    drawBoard(site, boards.square, place.squareSign);
    drawBoard(site, boards.info, place.infoBoard, true);
    drawBoard(site, boards.bicycle, place.bicycleBoard, true);
    drawBollardsAndBins(site);
    drawTables(site);
  }
}
