// Blades of grass around the player (FR-106), see world/nature/grass-field.ts. Looks and areas: content/2027/grass.json
import type { GrassLook } from '../../../content/schemas/grass';
import { isInOldTown, OLD_TOWN } from '../../../domain/city/old-town-area';
import { isGreen, isOpenLand, type GreenMap } from '../../../domain/nature/green-map';
import { MEADOW_COLOR } from '../../../world/city/district/ground-picture';
import type { TileView } from '../../../world/city/district/tile-view';
import { GrassField } from '../../../world/nature/grass-field';
import { paintOldTownGreen, readGreen, type FlatPart } from '../../../world/nature/green-pictures';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Width of the picture of a tile in which the meadows are searched */
const TILE_PX = 512;

let field: GrassField | null = null;
let oldTown: GreenMap | null = null;
/** Flat parts of the old town, until the map of its meadows is painted */
let flatParts: FlatPart[] = [];
const tileMaps = new WeakMap<TileView, GreenMap>();
/** A tile was missing. All squares are planted again as soon as other tiles are near */
let isWaiting = false;
let nearTiles: string | null = null;

/** A phone shows only the picture of the ground */
const hasBlades = (): boolean => Boolean(parts.levels.DETAIL.grass) && !parts.districts.SMALL_SCREEN;

export function rememberFlatPart(part: FlatPart): void {
  if (!hasBlades()) return;
  flatParts.push(part);
}

function mapOfTile(tile: TileView): GreenMap {
  const known = tileMaps.get(tile);
  if (known) return known;
  const size = parts.districts.districts.tile;
  const picture = parts.districtBuild.paintGround(tile, TILE_PX);
  const place = { x0: tile.cx - size / 2, z0: tile.cz - size / 2, scale: TILE_PX / size };
  const map = readGreen(picture.image as HTMLCanvasElement, place, MEADOW_COLOR);
  tileMaps.set(tile, map);
  return map;
}

function oldTownMap(): GreenMap {
  oldTown ??= paintOldTownGreen(flatParts, OLD_TOWN);
  flatParts = [];
  return oldTown;
}

function isMeadow(x: number, z: number): boolean {
  if (isInOldTown(x, z)) return isGreen(oldTownMap(), x, z) && !parts.terrain.footprint(x, z);
  const tile = parts.districts.districts.tileAt(x, z);
  if (!tile) {
    isWaiting = true;
    return false;
  }
  return isGreen(mapOfTile(tile), x, z) && !game.districtSolid(x, z) && !parts.water.isOnDeck(x, z);
}

const isOwnGround = (x: number, z: number): boolean =>
  content.districtStreets.ownGround.some(
    ({ box: [west, east, north, south] }) => x > west && x < east && z > north && z < south,
  );

function isEdgeOfTown(x: number, z: number): boolean {
  const tile = isInOldTown(x, z) ? null : parts.districts.districts.tileAt(x, z);
  if (!tile || tile.houses.length > content.grass.edgeOfTown.mostHouses) return false;
  return isOpenLand(mapOfTile(tile), x, z);
}

function lookAt(x: number, z: number): GrassLook {
  const { looks, usual, edgeOfTown, areas } = content.grass;
  const area = areas.find(({ at, radius }) => Math.hypot(x - at[0], z - at[1]) < radius);
  const name = area?.look ?? (isEdgeOfTown(x, z) ? edgeOfTown.look : usual);
  const look = looks[name];
  if (!look) throw new Error(`There is no grass ${name}`);
  return look;
}

export function grassStep(seconds: number): void {
  parts.trees.wind.value += seconds;
  if (!field) return;
  const { near } = parts.districts.districts;
  if (isWaiting && near !== nearTiles) {
    isWaiting = false;
    field.replant();
  }
  nearTiles = near;
  field.update(game.x, game.z);
}

export function setup(): void {
  const { grass } = parts.levels.DETAIL;
  // A phone shows only the picture of the ground
  if (!grass || parts.districts.SMALL_SCREEN) {
    flatParts = [];
    return;
  }
  field = new GrassField(grass, {
    heightAt: (x, z) => (!isOwnGround(x, z) && isMeadow(x, z) ? game.ground(x, z) : null),
    lookAt,
    wind: parts.trees.wind,
  });
  parts.renderer.S.add(field.group);
}
