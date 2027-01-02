// SANGAL ONE · Ponds and landing stages. Former names for domain/city/water.ts and world/city/water/
import { parts } from '../parts';
import { distanceToRing } from '../../../domain/city/ring';
import { findShore, isInWater, isOnStage } from '../../../domain/city/water';
import { LineFrame } from '../../../shared/geometry';
import { WaterView } from '../../../world/city/water/water';
import { content } from '../core/loaded-data';
import { game } from '../core/state';

// Nearest shore with its direction into the water (nx, nz)
export function waterShore(tile, x, z, reach = 40) {
  const shore = findShore(tile.water ?? [], x, z, reach);
  return shore && { ...shore, d: shore.distance, w: shore.area };
}
export const waterInside = (area, x, z, margin = 0) =>
  isInWater(area, x, z) && distanceToRing(area.outer, x, z) >= margin;
// Area above the water that can be walked on
export const waterDeck = (tile, x, z, halfLength, halfWidth, turn, height) =>
  (tile.decks ??= []).push({
    frame: new LineFrame({ x, z }, Math.cos(turn), -Math.sin(turn)),
    halfLength,
    halfWidth,
    height,
  });
const stageAt = (x, z) =>
  parts.districts.districts.tileAt(x, z)?.decks?.find((stage) => isOnStage(stage, x, z));

export function setup() {
  const water = new WaterView({
    scene: parts.renderer.S,
    sky: parts.renderer.sky,
    camera: parts.renderer.C,
    renderer: parts.renderer.R,
    grid: parts.districts.districts,
    content: content.waters,
    detail: () => ({ leafReach: parts.levels.DETAIL.mirror, hasHouses: parts.levels.DETAIL.big }),
    random: parts.renderer.rand,
  });
  parts.districtBuild.paintHooks.push((tile, context, phase) => phase && water.cutGround(tile, context));
  parts.districtBuild.tileHooks.push((tile, phase) => (phase ? water.addTo(tile) : water.prepare(tile)));
  const { districtSolid, districtGround } = game;
  game.districtSolid = (x, z) => !stageAt(x, z) && districtSolid(x, z);
  game.districtGround = (x, z) => stageAt(x, z)?.height ?? districtGround(x, z);
}
