// Hands the building kit and the measured old town to the places in world/places/old-town/
import { clipToOldTown } from '../../../../domain/city/old-town-area';
import { createBodyShapes } from '../../../../world/building-kit/body-collector';
import type { EastSite } from '../../../../world/places/old-town/east-tools';
import { data, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

const bodies = createBodyShapes();

export const eastSite = (): EastSite => ({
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
    slate: parts.marketHouses.materials.slate,
    roofTints: parts.measured.TILE_TINTS,
    flatRoof: parts.measured.flatRoof,
    clipToOldTown,
  },
  batch: game.batch,
});
