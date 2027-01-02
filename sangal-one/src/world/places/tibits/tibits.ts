import type { Group } from 'three';
import type { TibitsContent } from '../../../content/schemas/tibits';
import { createRandomFor } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import { showNearby, type HouseCity } from '../../building-kit/nearby-details';
import type { HouseDrawing, TibitsColors, TibitsMaterials } from './house-drawing';
import { createTibitsMaterials, readColors } from './materials';
import { drawStreetFront } from './street-front';
import { drawSurveyedShell, type SurveyedTile } from './surveyed-shell';
import { drawTower } from './tower';

/** The whole house without the scene around it */
export function drawHouse(drawing: HouseDrawing, tile: SurveyedTile): void {
  drawSurveyedShell(drawing, tile);
  for (const front of drawing.content.fronts) drawStreetFront(drawing, front);
  drawTower(drawing);
}

/** Tibits, Bahnhofplatz 1a: the former Eidgenössische Bank with its round tower. Its pictures are painted once. */
export class Tibits {
  readonly #content: TibitsContent;
  readonly #city: HouseCity;
  readonly #colors: TibitsColors;
  readonly #materials: TibitsMaterials;

  constructor(content: TibitsContent, city: HouseCity) {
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
    const [x, z] = this.#content.centre;
    group.add(showNearby(near, { x, z }, this.#city.detailDistance));
  }
}
