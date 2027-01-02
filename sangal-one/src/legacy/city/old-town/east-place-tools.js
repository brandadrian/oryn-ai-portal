// SANGAL ONE · Hands the building kit and the measured old town to the places in world/places/old-town/
import { createBodyShapes } from '../../../world/building-kit/body-collector';
import { S } from '../../core/renderer.js';
import { data, measured } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';
import { TILE_TINTS, clipCore, flatRoof } from '../measured.js';
import { placeTools } from '../place-tools.js';
import { footprint } from '../terrain.js';
import { schiefer } from './market-houses.js';

const bodies = createBodyShapes();

export const eastSite = () => ({
  tools: {
    ...placeTools(),
    scene: S,
    bodies,
    survey: {
      houses: measured.houses,
      roofs: measured.roofs,
      shapes: measured.shapes,
      fountains: measured.fountains,
      graben: measured.graben,
      roads: data,
    },
    isInsideHouse: footprint,
    slate: schiefer,
    roofTints: TILE_TINTS,
    flatRoof,
    clipToOldTown: (points) => clipCore(points),
  },
  batch: game.batch,
});
