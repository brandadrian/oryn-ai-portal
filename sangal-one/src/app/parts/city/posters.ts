// Poster columns and panels of the whole city, see world/city/furniture/poster-stands. Content: content/2027/posters.json
import type { Object3D } from 'three';
import { isInOldTown } from '../../../domain/city/old-town-area';
import type { Point } from '../../../shared/geometry';
import { BodyCollector } from '../../../world/building-kit/body-collector';
import type { CityBatch } from '../../../world/building-kit/city-batch';
import { drawPosterStands } from '../../../world/city/furniture/poster-stands';
import { bodyShapes } from '../../../world/places/body-shapes';
import type { PostersContent } from '../../../content/schemas/posters';
import { content, measured } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

type Stands = Pick<PostersContent, 'columns' | 'panels'>;

function draw(
  parent: Object3D,
  batch: CityBatch,
  stands: Stands,
  addObstacle: (place: Point, radius: number) => void,
): void {
  const kit = parts.facades.cityKit;
  const body = new BodyCollector(bodyShapes());
  drawPosterStands({ kit, batch, body, groundAt: game.ground, addObstacle }, parent, stands);
}

/** Key of the tile of the districts in which a stand is, or an empty text for the old town */
function placeOf({ at: [x, z] }: { at: readonly [x: number, z: number, turn?: number] }): string {
  const { origin, tile } = measured.index;
  return isInOldTown(x, z)
    ? ''
    : `${Math.floor((x - origin[0]) / tile)},${Math.floor((z - origin[1]) / tile)}`;
}

/** Before the street: the old town is put onto the ground there */
export function setup(): void {
  const { columns, panels } = content.posters;
  const byPlace = new Map<string, Stands>();
  const standsAt = (place: string): Stands => {
    const stands = byPlace.get(place) ?? { columns: [], panels: [] };
    byPlace.set(place, stands);
    return stands;
  };
  for (const column of columns) standsAt(placeOf(column)).columns.push(column);
  for (const panel of panels) standsAt(placeOf(panel)).panels.push(panel);
  const { onTile } = parts.placeDistricts.placeDistricts();
  for (const [place, stands] of byPlace)
    if (place)
      onTile(place, (tile, group, batch) => {
        draw(group, batch, stands, ({ x, z }, radius) => {
          tile.trunks.push([x, z, radius]);
        });
      });
    else draw(parts.renderer.S, game.batch, stands, parts.placeTools.placeTools().addObstacle);
}
