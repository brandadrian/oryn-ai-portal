// SANGAL ONE · Hands the building kit to the places in world/places/. Call it inside setup() or later
import { parts } from '../parts.js';
import { game } from '../core/state.js';

export const placeTools = () => ({
  kit: parts.facades.cityKit,
  shopFronts: parts.shopFronts.shopFrontBuilder,
  shapes: parts.shapes.shapes,
  surfaces: {
    paving: parts.renderer.stone,
    abbeyPaving: parts.renderer.abbeyPaving,
    grass: parts.renderer.grass,
    street: parts.renderer.street,
    roof: parts.renderer.roof,
  },
  random: parts.renderer.rand,
  hasLargePictures: parts.levels.DETAIL.big,
  groundAt: game.ground,
  loadPicture: parts.renderer.picture,
  addObstacle: ({ x, z }, radius) => parts.trees.collisions.push([x, z, radius]),
});
