import { parts } from '../parts.js';
import { game } from '../core/state.js';
// SANGAL ONE · Hands the measured districts to the hand-built places in world/places/. Call it inside setup() or later

export const placeDistricts = () => ({
  onTile: (key, draw) => parts.districtBuild.landmark(key, draw),
  onGround: (paint) => parts.districtBuild.paintHooks.push(paint),
  houseLooks: parts.districtBuild.QUARTER_HOUSES,
  isSolid: (x, z) => game.districtSolid(x, z),
  tileHeight: (...args) => parts.districts.tileHeight(...args),
  trees: () => ({
    crown: parts.districtBuild.nearCrown,
    stem: parts.districtBuild.stemGeo,
    leaves: parts.trees.leafMat,
  }),
});
