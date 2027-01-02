// Signs of content/<year>/signs.json: those of the old town at the start, those of a district with its lamps.
// Drawing: world/city/signs/
import type { Group, Object3D } from 'three';
import type { CityTile } from '../../../domain/city/tile';
import type { PlaceTools } from '../../../world/building-kit/place-tools';
import { drawSigns } from '../../../world/city/signs/signs';
import { content } from '../core/loaded-data';
import { parts } from '../parts';

const inCore = ({ at }: { at: [number, number] }): boolean => parts.districts.inCore(...at);

export function drawOldTownSigns(scene: Object3D, tools: Pick<PlaceTools, 'groundAt' | 'addObstacle'>): void {
  const { posts, gantries, plates } = content.signs;
  scene.add(
    drawSigns(
      { posts: posts.filter(inCore), gantries: gantries.filter(inCore), plates: plates.filter(inCore) },
      { groundAt: tools.groundAt, addObstacle: tools.addObstacle, isHouse: parts.terrain.footprint },
    ),
  );
}

/** Adds the signs of a district tile to `group`. Name plates hang in the old town only, so far */
export function addTileSigns(tile: CityTile, group: Group): void {
  const isHere = (sign: { at: [number, number] }): boolean =>
    !inCore(sign) && parts.districts.tileKey(...sign.at) === tile.key;
  const gantries = content.signs.gantries.filter(isHere);
  const posts = content.signs.posts.filter(isHere);
  if (!gantries.length && !posts.length) return;
  group.add(
    drawSigns(
      { posts, gantries, plates: [] },
      {
        groundAt: (x, z) => parts.districts.tileHeight(tile, x, z),
        addObstacle: ({ x, z }, radius) => tile.trunks.push([x, z, radius]),
        isHouse: () => false,
      },
    ),
  );
}
