// Signs of content/<year>/signs.json: those of the old town at the start, those of a district with its lamps.
// Drawing: world/city/signs/
import type { Group, Object3D } from 'three';
import { isInOldTown } from '../../../domain/city/old-town-area';
import { streetPlates, type Plate } from '../../../domain/city/street-plates';
import type { CityTile } from '../../../domain/city/tile';
import type { PlaceTools } from '../../../world/building-kit/place-tools';
import { drawSigns, widthOfPlate } from '../../../world/city/signs/signs';
import { content } from '../core/loaded-data';
import { parts } from '../parts';

/** Phones have no memory to spare for more pictures: they get the posts for walkers only */
const isPhone = (): boolean => document.documentElement.classList.contains('touch');

const inCore = ({ at }: { at: [number, number] }): boolean => parts.districts.inCore(...at);

export function drawOldTownSigns(scene: Object3D, tools: Pick<PlaceTools, 'groundAt' | 'addObstacle'>): void {
  const { posts, gantries, plates } = content.signs;
  const names = isPhone() ? [] : plates.filter(inCore);
  scene.add(
    drawSigns(
      { posts: posts.filter(inCore), gantries: gantries.filter(inCore), plates: names },
      { groundAt: tools.groundAt, addObstacle: tools.addObstacle, isHouse: parts.terrain.footprint },
    ),
  );
}

/** The names at the corners of a tile, in places of the game. The old town has its own entries */
function cornersOf(tile: CityTile): Plate[] {
  const walls = tile.houses.flatMap((house) => house.p);
  return streetPlates(tile.roads, walls, widthOfPlate)
    .map((plate): Plate => ({ ...plate, at: [tile.cx + plate.at[0], tile.cz + plate.at[1]] }))
    .filter(({ at }) => !isInOldTown(...at));
}

/** Adds the signs of a district tile to `group`: its entries and the names at its corners */
export function addTileSigns(tile: CityTile, group: Group): void {
  const isHere = (sign: { at: [number, number] }): boolean =>
    !inCore(sign) && parts.districts.tileKey(...sign.at) === tile.key;
  const gantries = isPhone() ? [] : content.signs.gantries.filter(isHere);
  const posts = content.signs.posts.filter(isHere);
  const names = isPhone() ? [] : cornersOf(tile);
  if (!gantries.length && !posts.length && !names.length) return;
  group.add(
    drawSigns(
      { posts, gantries, plates: [] },
      {
        groundAt: (x, z) => parts.districts.tileHeight(tile, x, z),
        addObstacle: ({ x, z }, radius) => tile.trunks.push([x, z, radius]),
        isHouse: () => false,
      },
      names,
    ),
  );
}
