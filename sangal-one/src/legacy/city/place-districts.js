import { game } from '../core/state.js';
// SANGAL ONE · Hands the measured districts to the hand-built places in world/places/. Call it inside setup() or later
import { QUARTER_HOUSES, landmark, nearCrown, paintHooks, stemGeo } from './district-build.js';
import { leafMat } from './trees.js';
import { tileHeight } from './districts.js';

export const placeDistricts = () => ({
  onTile: (key, draw) => landmark(key, draw),
  onGround: (paint) => paintHooks.push(paint),
  houseLooks: QUARTER_HOUSES,
  isSolid: (x, z) => game.districtSolid(x, z),
  tileHeight: (...args) => tileHeight(...args),
  trees: () => ({ crown: nearCrown, stem: stemGeo, leaves: leafMat }),
});
