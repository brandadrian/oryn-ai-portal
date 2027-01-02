// SANGAL ONE · Surfaces above and below the ground: bridges and underpasses. Former names for domain/levels/ and world/
// Which height counts depends on where somebody already stands: levelY is the height of the feet or wheels,
// levelOn the bridge or underpass below them, null on the ground
import { LevelMap, createStrip, heightOn, isInBox, isInHole } from '../../domain/levels/level-map';
import { CameraLevel, PlayerLevel } from '../../domain/levels/player-level';
import { addToLevels, createLayout } from '../../domain/underpass/layout';
import { createBridgeMaterials, prepareBridges } from '../../world/city/bridges/bridges';
import { createMaterials } from '../../world/places/underpass/materials';
import { createUnderpass } from '../../world/places/underpass/underpass';
import { content } from '../core/loaded-data.js';
import { DETAIL } from '../core/quality/levels.js';
import { hypot, rand } from '../core/renderer.js';
import { game } from '../core/state.js';
import { solid } from '../people/player.js';
import { landmark, withGrit } from './district-build.js';
import { coreParts, coreShown, districts, tileDistance, tileKey } from './districts.js';

export let levelY = null;
export let levelOn = null;
export const levels = new LevelMap();
const world = { levels, groundAt: (x, z) => game.ground(x, z), isDriving: () => !!game.drive };
const player = new PlayerLevel(world);
const camera = new CameraLevel(player, world);
let isCityHidden = false;

function share() {
  levelY = player.height;
  levelOn = player.floor;
}

export const stripHeight = heightOn;
export const inRect = isInBox;
export const inHole = isInHole;
export const levelAt = (x, z) => levels.cellAt(x, z);
export const addStrip = (x, z, u, w, startHeight, endHeight, halfWidth, { pre = 0, post = 0, ...rest }) =>
  levels.addStrip(
    createStrip({
      from: { x, z },
      to: { x: u, z: w },
      startHeight,
      endHeight,
      halfWidth,
      before: pre,
      after: post,
      ...rest,
    }),
  );

export const levelPick = (x, z, from, stepUp) => player.surfaceAt(x, z, from, stepUp).height;
// True or false where the level decides, null leaves it to the houses
export const levelSolid = (x, z) => player.isSolid(x, z);
// Trees, lamps and vehicles on another level are not in the way
export const sameLevel = (x, z) => player.isSameLevel(x, z);
export const sameHeight = (y) => y == null || Math.abs(y - feet()) < 2.5;
export const feet = () => player.heightAbove(game.x, game.z);
export const deckTop = (x, z) => player.topAt(x, z);

export function cameraSolid(x, z) {
  const answer = camera.isSolid(x, z);
  if (answer === 'city') return solid(x, z);
  return answer === 'districts' ? game.districtSolid(x, z) : answer;
}
export const cameraHeight = (x, z, wanted) => camera.heightAt(x, z, wanted, feet());

export function levelReset() {
  player.reset();
  share();
}
// Asks something as if the player stood on the ordinary ground, for a jump by map
export function onGround(ask) {
  const { height, floor } = player;
  levelReset();
  try {
    return ask();
  } finally {
    Object.assign(player, { height, floor });
    share();
  }
}

export function levelStep() {
  player.moveTo(game);
  share();
  if (game.drive && game.ride) game.ride.y = levelY;
  // In a room below the ground the rest of the city is not drawn
  const isDeep = player.isInRoom;
  if (!isDeep && !isCityHidden) return;
  isCityHidden = isDeep;
  for (const part of coreParts) part.visible = coreShown && !isDeep;
  for (const tile of districts.tiles.values())
    if (tile.group) tile.group.visible = !isDeep || tileDistance(tile, game.x, game.z) < 30;
}

// Wheels of a vehicle: its height goes along with it, after a jump the ground counts
export const wheelHeight = (vehicle, x, z) => levelPick(x, z, vehicle.y, 1) ?? vehicle.y;
export function trackVehicle(vehicle) {
  const { x, z } = vehicle;
  if (vehicle === game.ride) vehicle.y = feet();
  else {
    if (vehicle.y == null || hypot(x - vehicle.lx, z - vehicle.lz) > 12) {
      const isOnBridge = vehicle.ai?.path[0]?.deck;
      vehicle.y = (isOnBridge ? deckTop(x, z) : null) ?? game.ground(x, z);
    }
    vehicle.y = levelPick(x, z, vehicle.y) ?? vehicle.y;
  }
  vehicle.lx = x;
  vehicle.lz = z;
}

export function setup() {
  prepareBridges(content.bridges.bridges, levels, createBridgeMaterials(withGrit), tileKey, (key, draw) =>
    landmark(key, (_tile, group) => draw(group)),
  );
  prepareUnderpasses(content.underpasses);
}

// The pictures are painted when the first underpass is drawn, this keeps the order of the random numbers
function prepareUnderpasses(all) {
  let materials;
  for (const underpass of all.underpasses) {
    const layout = createLayout(underpass);
    addToLevels(layout, levels);
    landmark(underpass.tile, (_tile, group) => {
      materials ||= createMaterials(all, rand, DETAIL.big);
      group.add(createUnderpass(underpass, layout, all.shopFronts, materials));
    });
  }
}
