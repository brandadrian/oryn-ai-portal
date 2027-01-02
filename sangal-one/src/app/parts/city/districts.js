// SANGAL ONE · Loads the districts around the player. Former names for domain/city/. File format: docs/districts.md
import { parts } from '../parts';
import { DistrictMap } from '../../../domain/city/district-map';
import { distanceToOldTown, isInOldTown } from '../../../domain/city/old-town-area';
import { nameOfPlace } from '../../../domain/city/street-name';
import { heightInTile, readTileFile } from '../../../domain/city/tile';
import { TileLoader } from '../../../domain/city/tile-loader';
import { dataFolder, measured } from '../core/loaded-data';
import { game } from '../core/state';

export { isInOutline as inRing } from '../../../shared/geometry';
export { isInOldTown as inCore };
export let districts, SMALL_SCREEN, VIEW, coreParts, coreShown, coreSolids;
let loader;

const UPDATE_EVERY_MS = 200;
// The old town disappears a little further away than it comes back, otherwise it would flicker
const HIDE_LATER_M = 40;

export const tileKey = (x, z) => districts.keyAt(x, z);
export const tileDistance = (tile, x, z) => districts.distanceTo(tile, x, z);
export const tileHeight = (tile, x, z) => heightInTile(tile, districts, x, z);
export const outside = (x, z) => districts.isOutside(x, z);
export const tilesAround = (x, z, reach) => districts.keysAround(x, z, reach);
export const loadTile = (key) => loader.load(key);
// Loads everything around a place, so that somebody can stand there
export const loadAround = (x, z, reach = 90) => loader.loadAround(x, z, reach);
export const readTile = (place, file) => readTileFile(place, file, districts, (x, z) => game.ground(x, z));

export function districtStreet(x, z) {
  if (parts.decks.levelOn?.name && x === game.x && z === game.z) return parts.decks.levelOn.name;
  return nameOfPlace(districts, x, z);
}

async function fetchTile({ i, j }) {
  const response = await fetch(`${dataFolder}tiles/t${i}_${j}.tile`);
  if (!response.ok) throw new Error(response.status);
  return response.arrayBuffer();
}

function showOldTown() {
  const shouldShow = distanceToOldTown(game.x, game.z) < VIEW.load + (coreShown ? HIDE_LATER_M : 0);
  if (shouldShow === coreShown) return;
  coreShown = shouldShow;
  for (const part of coreParts) part.visible = shouldShow;
}

export function districtStep(now) {
  if (now < game.districtNext) return;
  game.districtNext = now + UPDATE_EVERY_MS;
  // While driving the tiles ahead are loaded first
  const ahead = game.drive ? Math.min(120, Math.abs(game.v) * 6) * Math.sign(game.v) : 0;
  loader.loadMore({ x: game.x + Math.sin(game.a) * ahead, z: game.z - Math.cos(game.a) * ahead });
  showOldTown();
  const near = loader.update(game, parts.citymap.travelTarget);
  if (near === districts.near) return;
  districts.near = near;
  parts.trees.collisions.length = coreSolids;
  for (const key of near.split(' ')) if (key) parts.trees.collisions.push(...districts.tiles.get(key).trunks);
}

export function setup() {
  VIEW = parts.levels.DETAIL.view;
  SMALL_SCREEN = document.documentElement.classList.contains('touch');
  districts = new DistrictMap(measured.index, measured.far);
  // Former name, railway.js uses it
  districts.n = districts.pointsPerSide;
  loader = new TileLoader(districts, VIEW, {
    fetchTile,
    build: (place, file) => parts.districtBuild.buildTile(readTile(place, file)),
    detail: (tile, distance) => {
      if (parts.districtBuild.detailTile(tile, distance)) parts.renderer.R.shadowMap.needsUpdate = true;
    },
    drop: parts.districtBuild.dropTile,
    now: () => performance.now(),
    warn: (message) => console.warn(message),
  });
  game.districtSolid = (x, z) => districts.isSolid(x, z);
  game.districtGround = (x, z) => districts.heightAt(x, z);
  measured.districtsReady = true;
  coreParts = parts.renderer.S.children.filter(
    (part) => (part.isMesh || part.isGroup) && part !== parts.renderer.sky,
  );
  coreShown = true;
  coreSolids = parts.trees.collisions.length;
  game.districtNext = 0;
}
