// SANGAL ONE · Ponds and landing stages. Former names for domain/city/water.ts and world/city/water/
import { distanceToRing } from '../../domain/city/ring';
import { findShore, isInWater, isOnStage } from '../../domain/city/water';
import { LineFrame } from '../../shared/geometry';
import { WaterView } from '../../world/city/water/water';
import { content } from '../core/loaded-data.js';
import { DETAIL } from '../core/quality/levels.js';
import { C, R, S, cos, rand, sin, sky } from '../core/renderer.js';
import { game } from '../core/state.js';
import { paintHooks, tileHooks } from './district-build.js';
import { districts } from './districts.js';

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
    frame: new LineFrame({ x, z }, cos(turn), -sin(turn)),
    halfLength,
    halfWidth,
    height,
  });
const stageAt = (x, z) => districts.tileAt(x, z)?.decks?.find((stage) => isOnStage(stage, x, z));

export function setup() {
  const water = new WaterView({
    scene: S,
    sky,
    camera: C,
    renderer: R,
    grid: districts,
    content: content.waters,
    detail: () => ({ leafReach: DETAIL.mirror, hasHouses: DETAIL.big }),
    random: rand,
  });
  paintHooks.push((tile, context, phase) => phase && water.cutGround(tile, context));
  tileHooks.push((tile, phase) => (phase ? water.addTo(tile) : water.prepare(tile)));
  const { districtSolid, districtGround } = game;
  game.districtSolid = (x, z) => !stageAt(x, z) && districtSolid(x, z);
  game.districtGround = (x, z) => stageAt(x, z)?.height ?? districtGround(x, z);
}
