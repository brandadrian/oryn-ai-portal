import { Group, LOD, Object3D } from 'three';
import type { TibitsContent } from '../../../content/schemas/tibits';
import { createRandomFor } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import type { HouseDrawing, TibitsColors, TibitsMaterials } from './house-drawing';
import { createTibitsMaterials, readColors } from './materials';
import { drawStreetFront } from './street-front';
import { drawSurveyedShell, type SurveyedTile } from './surveyed-shell';
import { drawTower } from './tower';

/** What the house needs of the running city */
export interface TibitsCity {
  /** Draws into a batch of its own and returns the group with its meshes */
  collect: (name: string, draw: (group: Group, batch: CityBatch) => void) => Group;
  /** Distance from which the fine details are hidden */
  detailDistance: number;
}

/** The whole house without the scene around it */
export function drawHouse(drawing: HouseDrawing, tile: SurveyedTile): void {
  drawSurveyedShell(drawing, tile);
  for (const front of drawing.content.fronts) drawStreetFront(drawing, front);
  drawTower(drawing);
}

/** Tibits, Bahnhofplatz 1a: the former Eidgenössische Bank with its round tower. Its pictures are painted once. */
export class Tibits {
  readonly #content: TibitsContent;
  readonly #city: TibitsCity;
  readonly #colors: TibitsColors;
  readonly #materials: TibitsMaterials;

  constructor(content: TibitsContent, city: TibitsCity) {
    this.#content = content;
    this.#city = city;
    this.#colors = readColors(content);
    this.#materials = createTibitsMaterials(content, this.#colors);
  }

  drawOn(tile: SurveyedTile & { key: string }, group: Group, main: CityBatch): void {
    const near = this.#city.collect(`${tile.key}/tibits-fein`, (_, batch) => {
      const drawing: HouseDrawing = {
        main,
        near: batch,
        materials: this.#materials,
        colors: this.#colors,
        content: this.#content,
        random: createRandomFor(this.#content.houseId),
      };
      drawHouse(drawing, tile);
    });
    group.add(this.#onlyNearby(near));
  }

  /** Shows the group only from nearby. Its parts are too small for shadows. */
  #onlyNearby(near: Group): LOD {
    near.traverse((object) => {
      object.castShadow = false;
    });
    const [x, z] = this.#content.centre;
    near.position.set(-x, 0, -z);
    near.updateMatrix();
    const lod = new LOD();
    lod.position.set(x, 0, z);
    lod.addLevel(near, 0);
    lod.addLevel(new Object3D(), this.#city.detailDistance);
    return lod;
  }
}
