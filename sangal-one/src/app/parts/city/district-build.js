// SANGAL ONE · Draws the districts. Former names for world/city/district/
import { parts } from '../parts';
import { Group } from 'three';
import { KINDS_WITH_SIDEWALK, ROAD_LOOKS } from '../../../domain/city/road-kinds';
import { addBatchTo } from '../../../world/building-kit/batch-meshes';
import { CityBatch } from '../../../world/building-kit/city-batch';
import { createDistrictMaterials, createTreeBodies } from '../../../world/city/district/district-materials';
import { DistrictAdditions, DistrictView } from '../../../world/city/district/district-view';
import { addGrit, createGrit } from '../../../world/city/district/ground-material';
import { addHorizon } from '../../../world/city/district/horizon';
import { loadPicture } from '../../../world/rendering/picture-loader';
import { dataFolder } from '../core/loaded-data';
import { game } from '../core/state';

export { GROUND_COLORS } from '../../../world/city/district/ground-picture';
export { ROAD_LOOKS as ROAD_STYLE, KINDS_WITH_SIDEWALK as SIDEWALK };
export let boxMat, nearCrown, stemGeo, stemMat;
let grit, view;

const additions = new DistrictAdditions();
export const paintHooks = additions.paint;
export const tileHooks = additions.tile;
export const landmarksOf = additions.landmarks;
export const landmark = (key, draw) => additions.addLandmark(key, draw);
export const withGrit = (material) => addGrit(material, () => grit);

// Changes of the places to measured houses, with the former short names
export const QUARTER_HOUSES = {};
function lookOf(id) {
  const former = QUARTER_HOUSES[id];
  if (!former) return undefined;
  const { hide, wall, roof: roofColor, shingle, ...style } = former;
  return {
    isHidden: !!hide,
    wallColor: wall,
    roofColor,
    hasShingles: !!shingle,
    style: parts.facades.readFormerLook(style),
  };
}

// Collects what is drawn by put, quad, tri and box in a group of its own instead of the old town
export function collect(name, draw) {
  const former = game.batch;
  const batch = new CityBatch(parts.renderer.cube, name);
  const group = new Group();
  group.matrixAutoUpdate = false;
  game.batch = batch;
  try {
    draw(group, batch);
    addBatchTo(group, batch, { parts: parts.facades.KIT, boxMaterial: boxMat, groundAt: game.ground });
  } finally {
    game.batch = former;
  }
  return group;
}

export const paintGround = (tile, size) => view.paintGround(tile, size);
export const plantTile = (tile) => view.plantTrees(tile);
export const buildTile = (tile) => view.build(tile);
export const buildKit = (tile, quarter) => view.buildQuarter(tile, quarter);
export const dropTile = (tile) => view.drop(tile);
export const detailTile = (tile, distance) =>
  view.detail(tile, distance, {
    player: game,
    now: performance.now(),
    range: parts.districts.VIEW,
    groundPx: parts.levels.DETAIL.ground,
  });

// The horizon begins a little before the tiles end
const OVERLAP_M = 60;

export function setup() {
  grit = createGrit(parts.renderer.rand);
  const materials = createDistrictMaterials(
    parts.renderer.rand,
    parts.facades.cityKit.plasters,
    parts.renderer.roof.map,
  );
  const trees = createTreeBodies();
  boxMat = materials.boxes;
  ({ nearCrown, trunk: stemGeo, bark: stemMat } = trees);
  view = new DistrictView({
    scene: parts.renderer.S,
    districts: parts.districts.districts,
    levels: parts.decks.levels,
    additions,
    materials,
    trees,
    leaves: parts.trees.leafMat,
    kit: parts.facades.cityKit,
    clock: { parent: parts.renderer.S, face: parts.shapes.clock },
    lookOf,
    addGrit: withGrit,
    heightAboveGround: (x, z) => parts.decks.deckTop(x, z) - game.ground(x, z),
    collect,
  });
  const map = loadPicture(`${dataFolder}tiles/map_all.webp`, { maxWidth: parts.levels.DETAIL.picture });
  addHorizon(parts.renderer.S, parts.districts.districts, map, {
    value: parts.districts.VIEW.load - OVERLAP_M,
  });
}
