// SANGAL ONE · Hands the building kit to the places in world/places/. Call it inside setup() or later
import { shapes } from '../core/parts.js';
import { DETAIL } from '../core/quality/levels.js';
import { abbeyPaving, grass, picture, rand, roof, stone, street } from '../core/renderer.js';
import { game } from '../core/state.js';
import { cityKit } from './facades.js';
import { shopFrontBuilder } from './shop-fronts.js';
import { collisions } from './trees.js';

export const placeTools = () => ({
  kit: cityKit,
  shopFronts: shopFrontBuilder,
  shapes,
  surfaces: { paving: stone, abbeyPaving, grass, street, roof },
  random: rand,
  hasLargePictures: DETAIL.big,
  groundAt: game.ground,
  loadPicture: picture,
  addObstacle: ({ x, z }, radius) => collisions.push([x, z, radius]),
});
