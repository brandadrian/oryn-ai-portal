// SANGAL ONE · Draws the districts. Former names for world/city/district/
import { Group } from 'three';
import { KINDS_WITH_SIDEWALK, ROAD_LOOKS } from '../../domain/city/road-kinds';
import { addBatchTo } from '../../world/building-kit/batch-meshes';
import { CityBatch } from '../../world/building-kit/city-batch';
import { createDistrictMaterials, createTreeBodies } from '../../world/city/district/district-materials';
import { DistrictAdditions, DistrictView } from '../../world/city/district/district-view';
import { addGrit, createGrit } from '../../world/city/district/ground-material';
import { addHorizon } from '../../world/city/district/horizon';
import { loadPicture } from '../../world/rendering/picture-loader';
import { dataFolder } from '../core/loaded-data.js';
import { clock } from '../core/parts.js';
import { DETAIL } from '../core/quality/levels.js';
import { S, cube, rand, roof } from '../core/renderer.js';
import { game } from '../core/state.js';
import { deckTop, levels } from './decks.js';
import { VIEW, districts } from './districts.js';
import { KIT, cityKit, readFormerLook } from './facades.js';
import { leafMat } from './trees.js';

export { GROUND_COLORS } from '../../world/city/district/ground-picture';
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
    style: readFormerLook(style),
  };
}

// Collects what is drawn by put, quad, tri and box in a group of its own instead of the old town
export function collect(name, draw) {
  const former = game.batch;
  const batch = new CityBatch(cube, name);
  const group = new Group();
  group.matrixAutoUpdate = false;
  game.batch = batch;
  try {
    draw(group, batch);
    addBatchTo(group, batch, { parts: KIT, boxMaterial: boxMat, groundAt: game.ground });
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
    range: VIEW,
    groundPx: DETAIL.ground,
  });

// The horizon begins a little before the tiles end
const OVERLAP_M = 60;

export function setup() {
  grit = createGrit(rand);
  const materials = createDistrictMaterials(rand, cityKit.plasters, roof.map);
  const trees = createTreeBodies();
  boxMat = materials.boxes;
  ({ nearCrown, trunk: stemGeo, bark: stemMat } = trees);
  view = new DistrictView({
    scene: S,
    districts,
    levels,
    additions,
    materials,
    trees,
    leaves: leafMat,
    kit: cityKit,
    clock: { parent: S, face: clock },
    lookOf,
    addGrit: withGrit,
    heightAboveGround: (x, z) => deckTop(x, z) - game.ground(x, z),
    collect,
  });
  const map = loadPicture(`${dataFolder}tiles/map_all.webp`, { maxWidth: DETAIL.picture });
  addHorizon(S, districts, map, { value: VIEW.load - OVERLAP_M });
}
