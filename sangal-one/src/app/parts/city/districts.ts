// Loads the districts around the player, see domain/city/. File format: docs/districts.md
import { Group, Mesh, type Object3D } from 'three';
import { DistrictMap } from '../../../domain/city/district-map';
import { distanceToOldTown, isInOldTown } from '../../../domain/city/old-town-area';
import { clearStreet, gradeTile } from '../../../domain/city/street-grade';
import { nameOfPlace } from '../../../domain/city/street-name';
import { heightInTile, isLoaded, readTileFile, type TilePlace } from '../../../domain/city/tile';
import { TileLoader } from '../../../domain/city/tile-loader';
import type { TileView } from '../../../world/city/district/tile-view';
import type { QualityLevel } from '../../quality/levels';
import { content, dataFolder, measured } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

export let districts: DistrictMap<TileView>;
export let SMALL_SCREEN: boolean;
/** Distances in metres up to which tiles are loaded and drawn */
export let VIEW: QualityLevel['view'];
/** Everything that belongs to the old town, and whether it is shown */
export let coreParts: Object3D[];
export let coreShown: boolean;
/** Before that the old town gives the height everywhere */
export let isReady = false;
/** Number of obstacles in the old town. Those of the tiles follow after them */
let coreSolids: number;
let loader: TileLoader<TileView>;

const UPDATE_EVERY_MS = 200;
/** The old town disappears a little further away than it comes back, otherwise it would flicker */
const HIDE_LATER_M = 40;

export const inCore: (x: number, z: number) => boolean = isInOldTown;
export const tileKey = (x: number, z: number): string => districts.keyAt(x, z);
export const tileDistance = (tile: Pick<TilePlace, 'cx' | 'cz'>, x: number, z: number): number =>
  districts.distanceTo(tile, x, z);
export const tileHeight = (tile: TilePlace, x: number, z: number): number =>
  heightInTile(tile, districts, x, z);
export const outside = (x: number, z: number): boolean => districts.isOutside(x, z);
export const tilesAround = (x: number, z: number, reach: number): string[] =>
  districts.keysAround(x, z, reach);
/** Loads everything around a place, so that somebody can stand there */
export const loadAround = (x: number, z: number, reach = 90): Promise<unknown[]> =>
  loader.loadAround(x, z, reach);

export const loadTile = (key: string): Promise<unknown> => loader.load(key);

/** Name of the street, bridge or underpass */
export function districtStreet(x: number, z: number): string | undefined {
  const floorName = parts.decks.levelOn?.name;
  if (floorName && x === game.x && z === game.z) return floorName;
  return nameOfPlace(districts, x, z);
}

async function fetchTile({ i, j }: TilePlace): Promise<ArrayBuffer> {
  const response = await fetch(`${dataFolder}tiles/t${i}_${j}.tile`);
  if (!response.ok) throw new Error(String(response.status));
  return response.arrayBuffer();
}

function showOldTown(): void {
  const shouldShow = distanceToOldTown(game.x, game.z) < VIEW.load + (coreShown ? HIDE_LATER_M : 0);
  if (shouldShow === coreShown) return;
  coreShown = shouldShow;
  for (const part of coreParts) part.visible = shouldShow;
}

/** The trees of the near tiles become obstacles. */
function changeObstacles(near: string): void {
  const { collisions } = parts.trees;
  collisions.length = coreSolids;
  for (const key of near.split(' ')) {
    const tile = districts.tiles.get(key);
    if (isLoaded<TileView>(tile)) collisions.push(...tile.trunks);
  }
}

export function districtStep(now: number): void {
  if (now < game.districtNext) return;
  game.districtNext = now + UPDATE_EVERY_MS;
  // While driving the tiles ahead are loaded first
  const ahead = game.drive ? Math.min(120, Math.abs(game.v) * 6) * Math.sign(game.v) : 0;
  loader.loadMore({ x: game.x + Math.sin(game.a) * ahead, z: game.z - Math.cos(game.a) * ahead });
  showOldTown();
  const near = loader.update(game, parts.citymap.travelTarget);
  if (near === districts.near) return;
  districts.near = near;
  changeObstacles(near);
}

const createLoader = (): TileLoader<TileView> =>
  new TileLoader(districts, VIEW, {
    fetchTile,
    build: (place, file) => {
      const tile = readTileFile(place, file, districts, (x, z) => game.ground(x, z));
      const { oberstrasse } = content;
      gradeTile(tile, districts, oberstrasse.grade);
      clearStreet(tile, oberstrasse.grade, oberstrasse.street.width / 2);
      parts.districtBuild.buildTile(tile);
    },
    detail: (tile, distance) => {
      if (parts.districtBuild.detailTile(tile, distance)) parts.renderer.R.shadowMap.needsUpdate = true;
    },
    drop: (tile) => {
      parts.districtBuild.dropTile(tile);
    },
    now: () => performance.now(),
    warn: (message) => {
      console.warn(message);
    },
  });

export function setup(): void {
  VIEW = parts.levels.DETAIL.view;
  SMALL_SCREEN = document.documentElement.classList.contains('touch');
  districts = new DistrictMap(measured.index, measured.far);
  loader = createLoader();
  game.districtSolid = (x, z) => districts.isSolid(x, z);
  game.districtGround = (x, z) => districts.heightAt(x, z);
  isReady = true;
  coreParts = parts.renderer.S.children.filter(
    (part) => (part instanceof Mesh || part instanceof Group) && part !== parts.renderer.sky,
  );
  coreShown = true;
  coreSolids = parts.trees.collisions.length;
  game.districtNext = 0;
}
