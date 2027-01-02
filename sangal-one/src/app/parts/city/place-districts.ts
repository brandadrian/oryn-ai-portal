// Hands the measured districts to the hand-built places in world/places/. Call it inside setup() or later
import type { Districts } from '../../../world/places/place-kit/district-tile';
import { game } from '../core/state';
import { parts } from '../parts';

export const placeDistricts = (): Districts => ({
  onTile: (key, draw) => {
    parts.districtBuild.landmark(key, draw);
  },
  onGround: (paint) => {
    parts.districtBuild.paintHooks.push(paint);
  },
  houseLooks: parts.districtBuild.QUARTER_HOUSES,
  isSolid: (x, z) => game.districtSolid(x, z),
  tileHeight: (tile, x, z) => parts.districts.tileHeight(tile, x, z),
  trees: () => ({
    crown: parts.districtBuild.treeBodies.nearCrown,
    stem: parts.districtBuild.treeBodies.trunk,
    leaves: parts.trees.leafMat,
  }),
});
