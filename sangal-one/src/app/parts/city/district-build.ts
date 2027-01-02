// Draws the districts, see world/city/district/
import { Group, type Material, type MeshStandardMaterial, type Texture } from 'three';
import type { CityTile } from '../../../domain/city/tile';
import type { Point } from '../../../shared/geometry';
import { addBatchTo } from '../../../world/building-kit/batch-meshes';
import { CityBatch } from '../../../world/building-kit/city-batch';
import {
  createDistrictMaterials,
  createTreeBodies,
  type TreeBodies,
} from '../../../world/city/district/district-materials';
import { DistrictAdditions, DistrictView, type Landmark } from '../../../world/city/district/district-view';
import { addGrit, createGrit } from '../../../world/city/district/ground-material';
import { addHorizon } from '../../../world/city/district/horizon';
import type { TileView } from '../../../world/city/district/tile-view';
import { showTreesByDistance } from '../../../world/city/tree-reach';
import type { HouseLook } from '../../../world/places/place-kit/district-tile';
import { toQuarterLook } from '../../../world/places/place-kit/house-looks';
import { loadPicture } from '../../../world/rendering/picture-loader';
import { content, dataFolder } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

export { ROAD_LOOKS as ROAD_STYLE, KINDS_WITH_SIDEWALK as SIDEWALK } from '../../../domain/city/road-kinds';
export let boxMat: Material;
export let treeBodies: TreeBodies;
let grit: Texture;
let view: DistrictView;

const additions = new DistrictAdditions();
/** What places add to the tiles */
export const paintHooks: DistrictAdditions['paint'] = additions.paint;
export const tileHooks: DistrictAdditions['tile'] = additions.tile;
export function landmark(key: string, draw: Landmark): void {
  additions.addLandmark(key, draw);
}
function lawnPicture(): Texture {
  const { map } = parts.renderer.grass;
  if (!map) throw new Error('The meadow has no picture');
  return map;
}
export const withGrit = (material: MeshStandardMaterial): MeshStandardMaterial =>
  addGrit(
    material,
    () => grit,
    () => lawnPicture(),
  );

/** Changes of the places to measured houses, by the number of the building */
export const QUARTER_HOUSES: Record<string, HouseLook> = {};

/** Collects what is drawn into `game.batch` in a group of its own instead of the old town. */
export function collect(name: string, draw: (group: Group, batch: CityBatch) => void): Group {
  const former = game.batch;
  const batch = new CityBatch(parts.renderer.cube, name);
  const group = new Group();
  group.matrixAutoUpdate = false;
  game.batch = batch;
  try {
    draw(group, batch);
    addBatchTo(group, batch, {
      parts: parts.facades.cityKit.parts,
      boxMaterial: boxMat,
      groundAt: game.ground,
    });
  } finally {
    game.batch = former;
  }
  return group;
}

export const paintGround = (tile: TileView, size: number): Texture => view.paintGround(tile, size);
export function plantTile(tile: TileView): void {
  view.plantTrees(tile);
}
export function buildTile(tile: CityTile): void {
  view.build(tile);
}
export function dropTile(tile: TileView): void {
  view.drop(tile);
}
/** Returns whether houses were added. */
export const detailTile = (tile: TileView, distance: number): boolean =>
  view.detail(tile, distance, {
    player: game,
    now: performance.now(),
    range: parts.districts.VIEW,
    groundPx: parts.levels.DETAIL.ground,
  });

/** The sample of the Oberstrasse has its real width and draws its own markings */
function shapeStreet(name: unknown, line: readonly Point[]) {
  const { oberstrasse } = content;
  const middle = line[Math.floor(line.length / 2)];
  if (!middle || name !== oberstrasse.street.name) return {};
  const { from, to, width } = oberstrasse.street;
  const isBetween = middle.x < from[0] && middle.x > to[0];
  return isBetween ? { half: width / 2, hasNoCentreLine: true } : {};
}

/** The horizon begins a little before the tiles end */
const OVERLAP_M = 60;

function lookOf(id: string): ReturnType<typeof toQuarterLook> | undefined {
  const look = QUARTER_HOUSES[id];
  return look && toQuarterLook(look);
}

export function setup(): void {
  const { rand: random, roof, S: scene } = parts.renderer;
  grit = createGrit(random);
  const materials = createDistrictMaterials(random, parts.facades.cityKit.plasters, roof.map);
  treeBodies = createTreeBodies();
  const treeReach = { value: parts.districts.VIEW.tree };
  const tileLeaves = parts.trees.createTileLeaves();
  showTreesByDistance(tileLeaves, treeReach, false);
  showTreesByDistance(treeBodies.farLeaves, treeReach, true);
  boxMat = materials.boxes;
  view = new DistrictView({
    scene,
    districts: parts.districts.districts,
    levels: parts.decks.levels,
    additions,
    ownGround: content.districtStreets.ownGround.map(({ box }) => box),
    materials,
    trees: treeBodies,
    leaves: tileLeaves,
    treeReach,
    kit: parts.facades.cityKit,
    clock: { parent: scene, face: parts.shapes.clock },
    lookOf,
    shapeStreet,
    addGrit: withGrit,
    heightAboveGround: (x, z) => (parts.decks.deckTop(x, z) ?? 0) - game.ground(x, z),
    collect,
  });
  const map = loadPicture(`${dataFolder}tiles/map_all.webp`, { maxWidth: parts.levels.DETAIL.picture });
  addHorizon(scene, parts.districts.districts, map, { value: parts.districts.VIEW.load - OVERLAP_M });
}
