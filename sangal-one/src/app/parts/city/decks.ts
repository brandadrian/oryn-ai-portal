// Surfaces above and below the ground: bridges and underpasses, see domain/levels/.
// Which height counts depends on where somebody already stands
import type { UnderpassesContent } from '../../../content/schemas/underpasses';
import {
  createStrip,
  heightOn,
  isInBox,
  isInHole,
  LevelMap,
  type Floor,
  type LevelCell,
} from '../../../domain/levels/level-map';
import { CameraLevel, PlayerLevel, type LevelWorld } from '../../../domain/levels/player-level';
import { addToLevels, createLayout } from '../../../domain/underpass/layout';
import { createBridgeMaterials, prepareBridges } from '../../../world/city/bridges/bridges';
import { createMaterials, type UnderpassMaterials } from '../../../world/places/underpass/materials';
import { createUnderpass } from '../../../world/places/underpass/underpass';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Bridge or underpass below the feet, null on the ground */
export let levelOn: Floor | null = null;
export const levels = new LevelMap();
const world: LevelWorld = { levels, groundAt: (x, z) => game.ground(x, z), isDriving: () => game.drive };
const player = new PlayerLevel(world);
const camera = new CameraLevel(player, world);
let isCityHidden = false;
/** In a room below the ground only tiles nearer than this are drawn */
const SEEN_FROM_BELOW_M = 30;
const SAME_HEIGHT_M = 2.5;
/** A vehicle that moved further than this jumped */
const JUMP_M = 12;

export const stripHeight: typeof heightOn = heightOn;
export const inRect: typeof isInBox = isInBox;
export const inHole: typeof isInHole = isInHole;
export const levelAt = (x: number, z: number): LevelCell | undefined => levels.cellAt(x, z);

type StripEnds = [fromX: number, fromZ: number, toX: number, toZ: number];
type StripSize = [startHeight: number, endHeight: number, halfWidth: number];
/** Adds a straight piece that can be walked on. */
export function addStrip(
  ...[fromX, fromZ, toX, toZ, startHeight, endHeight, halfWidth, look]: [
    ...StripEnds,
    ...StripSize,
    look: { thick?: number; name?: string | null },
  ]
): void {
  const [from, to] = [
    { x: fromX, z: fromZ },
    { x: toX, z: toZ },
  ];
  levels.addStrip(createStrip({ from, to, startHeight, endHeight, halfWidth, ...look }));
}

/** True or false where the level decides, null leaves it to the houses */
export const isPlayerBelow = (): boolean => player.isBelow;
export const levelSolid = (x: number, z: number): boolean | null => player.isSolid(x, z);
/** Trees, lamps and vehicles on another level are not in the way */
export const sameLevel = (x: number, z: number): boolean => player.isSameLevel(x, z);
export const feet = (): number => player.heightAbove(game.x, game.z);
export const sameHeight = (y: number | null | undefined): boolean =>
  y === null || y === undefined || Math.abs(y - feet()) < SAME_HEIGHT_M;
export const deckTop = (x: number, z: number): number | null => player.topAt(x, z);

/** Feet of somebody who walks on the ground: on a raised platform a little higher, never on a bridge above. */
export const walkerHeight = (x: number, z: number): number => heightFrom(x, z, game.ground(x, z));

export function cameraSolid(x: number, z: number): boolean {
  const answer = camera.isSolid(x, z);
  if (answer === 'city') return parts.player.solid(x, z);
  return answer === 'districts' ? game.districtSolid(x, z) : answer;
}
export const cameraHeight = (x: number, z: number, wanted: number): number =>
  camera.heightAt(x, z, wanted, feet());

export function levelReset(): void {
  player.reset();
  levelOn = null;
}

/** The player gets out of a vehicle here. `height` is the one of its floor. */
export function arriveAt(x: number, z: number, height: number): void {
  levelReset();
  player.arriveAt({ x, z }, height);
}

/** Asks something as if the player stood on the ordinary ground, for a jump by map. */
export function onGround<Answer>(ask: () => Answer): Answer {
  const { height, floor } = player;
  levelReset();
  try {
    return ask();
  } finally {
    Object.assign(player, { height, floor });
    levelOn = floor;
  }
}

export function levelStep(): void {
  const height = player.moveTo(game);
  levelOn = player.floor;
  if (game.drive && game.ride) game.ride.y = height;
  // In a room below the ground the rest of the city is not drawn
  const isDeep = player.isInRoom;
  if (!isDeep && !isCityHidden) return;
  isCityHidden = isDeep;
  const { coreParts, coreShown, districts } = parts.districts;
  for (const part of coreParts) part.visible = coreShown && !isDeep;
  for (const tile of districts.tiles.values())
    if ('group' in tile)
      tile.group.visible = !isDeep || districts.distanceTo(tile, game.x, game.z) < SEEN_FROM_BELOW_M;
}

/** Vehicle whose height goes along with it. After a jump the ground counts */
export interface LevelVehicle {
  x: number;
  z: number;
  y?: number | null;
  /** Place of the last step */
  lx?: number;
  lz?: number;
  ai?: { path: readonly { deck?: unknown }[] } | null;
}

const heightFrom = (x: number, z: number, from: number, stepUp?: number): number =>
  player.surfaceAt(x, z, from, stepUp).height ?? from;

export const wheelHeight = (vehicle: { y: number }, x: number, z: number): number =>
  heightFrom(x, z, vehicle.y, 1);

const didJump = ({ x, z, lx = x, lz = z }: LevelVehicle): boolean => Math.hypot(x - lx, z - lz) > JUMP_M;

export function trackVehicle(vehicle: LevelVehicle): void {
  const { x, z } = vehicle;
  if (vehicle === game.ride) vehicle.y = feet();
  else {
    let from = vehicle.y;
    if (from === null || from === undefined || didJump(vehicle)) {
      const isOnBridge = Boolean(vehicle.ai?.path[0]?.deck);
      from = (isOnBridge ? deckTop(x, z) : null) ?? game.ground(x, z);
    }
    vehicle.y = heightFrom(x, z, from);
  }
  vehicle.lx = x;
  vehicle.lz = z;
}

/** The pictures are painted when the first underpass is drawn, this keeps the order of the random numbers. */
function prepareUnderpasses(all: UnderpassesContent): void {
  let materials: UnderpassMaterials | undefined;
  for (const underpass of all.underpasses) {
    const layout = createLayout(underpass);
    addToLevels(layout, levels);
    parts.districtBuild.landmark(underpass.tile, (_tile, group) => {
      materials ??= createMaterials(all, parts.renderer.rand, parts.levels.DETAIL.big);
      group.add(createUnderpass(underpass, layout, all.shopFronts, materials));
    });
  }
}

export function setup(): void {
  const { landmark, withGrit } = parts.districtBuild;
  prepareBridges(
    content.bridges.bridges,
    levels,
    createBridgeMaterials(withGrit),
    parts.districts.tileKey,
    (key, draw) => {
      landmark(key, (_tile, group) => {
        draw(group);
      });
    },
  );
  prepareUnderpasses(content.underpasses);
}
