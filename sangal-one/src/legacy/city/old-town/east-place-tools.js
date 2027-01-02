// SANGAL ONE · Hands the building kit and the measured old town to the places in world/places/old-town/
import { parts } from '../../parts.js';
import { createBodyShapes } from '../../../world/building-kit/body-collector';
import { data, measured } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';

const bodies = createBodyShapes();

export const eastSite = () => ({
  tools: {
    ...parts.placeTools.placeTools(),
    scene: parts.renderer.S,
    bodies,
    survey: {
      houses: measured.houses,
      roofs: measured.roofs,
      shapes: measured.shapes,
      fountains: measured.fountains,
      graben: measured.graben,
      roads: data,
    },
    isInsideHouse: parts.terrain.footprint,
    slate: parts.marketHouses.schiefer,
    roofTints: parts.measured.TILE_TINTS,
    flatRoof: parts.measured.flatRoof,
    clipToOldTown: (points) => parts.measured.clipCore(points),
  },
  batch: game.batch,
});
