// Ponds and landing stages, see domain/city/water.ts and world/city/water/
import { distanceToRing } from '../../../domain/city/ring';
import {
  findShore,
  isInWater,
  isOnStage,
  type Shore,
  type Stage,
  type WaterArea,
} from '../../../domain/city/water';
import { WaterView } from '../../../world/city/water/water';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Nearest shore with its direction into the water */
export const waterShore = (
  tile: { water?: readonly WaterArea[] },
  x: number,
  z: number,
  reach: number,
): Shore | null => findShore(tile.water ?? [], x, z, reach);

export const waterInside = (area: WaterArea, x: number, z: number, margin: number): boolean =>
  isInWater(area, x, z) && distanceToRing(area.outer, x, z) >= margin;

/** Adds an area above the water that can be walked on */
export function waterDeck(tile: { decks?: Stage[] }, stage: Stage): void {
  (tile.decks ??= []).push(stage);
}

/** A raft floats here. Nobody can walk on it, but swimmers keep away */
export function waterRaft(
  tile: { rafts?: (readonly [number, number])[] },
  raft: readonly [number, number],
): void {
  (tile.rafts ??= []).push(raft);
}

const stageAt = (x: number, z: number): Stage | undefined =>
  parts.districts.districts.tileAt(x, z)?.decks?.find((stage) => isOnStage(stage, x, z));

/** True on a jetty or landing stage */
export const isOnDeck = (x: number, z: number): boolean => stageAt(x, z) !== undefined;

export function setup(): void {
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
  parts.districtBuild.paintHooks.push((tile, context, phase) => {
    if (phase) water.cutGround(tile, context);
  });
  parts.districtBuild.tileHooks.push((tile, phase) => {
    if (phase) water.addTo(tile);
    else water.prepare(tile);
  });
  const { districtSolid, districtGround } = game;
  game.districtSolid = (x, z) => !stageAt(x, z) && districtSolid(x, z);
  game.districtGround = (x, z) => stageAt(x, z)?.height ?? districtGround(x, z);
}
