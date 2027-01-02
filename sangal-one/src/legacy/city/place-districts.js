// SANGAL ONE · Hands the measured districts to the hand-built places in world/places/. Call it inside setup() or later
import { QUARTER_HOUSES, landmark, paintHooks } from './district-build.js';
import { tileHeight } from './districts.js';

export const placeDistricts = () => ({
  onTile: (key, draw) => landmark(key, draw),
  onGround: (paint) => paintHooks.push(paint),
  houseLooks: QUARTER_HOUSES,
  tileHeight: (...args) => tileHeight(...args),
});
