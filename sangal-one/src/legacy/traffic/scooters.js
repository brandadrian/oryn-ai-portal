// SANGAL ONE · Rental scooters: model, parking places in the whole city, renting and riding while standing.
// A scooter is a vehicle type like the others, so steering, obstacles, bridges and pedestrians come from vehicles.js.
// All sizes, colours, positions and texts are in content/<year>/scooters.json. The work is done in
// domain/traffic/scooter-*.ts, world/vehicles/*scooter*.ts, audio/scooter-sounds.ts and ui/scooter-help.ts.
import * as T from 'three';
import { game } from '../core/state.js';
import { content, data } from '../core/loaded-data.js';
import { VEHICLES, fleet, nearVehicle, placeVehicle } from './vehicles.js';
import { DETAIL, LEVEL } from '../core/quality/levels.js';
import { S, cube, tex } from '../core/renderer.js';
import { ball } from '../core/parts.js';
import { blob, hero, shadow } from '../people/people.js';
import { districts, inCore, inRing, outside, tileDistance, tileKey, tilesAround } from '../city/districts.js';
import { inHole, inRect, levelAt, stripHeight } from '../city/decks.js';
import { gapAt, segs } from './traffic.js';
import { dice } from '../city/facades.js';
import { BUS_STOPS } from './bus-data.js';
import { key } from '../ui/input.js';
import { heroShadow } from '../ui/camera.js';
import { audio, burst, gainNode, phone, playing, sfxBus, tone } from '../audio/sound.js';
import { createShapes, LETTERING_SIZE, paintLettering } from '../../world/vehicles/scooter-model';
import { createGeometries } from '../../world/vehicles/scooter-parts';
import { createParkedScooters, createRiddenScooter } from '../../world/vehicles/scooter-drawing';
import { createRiderPose } from '../../world/vehicles/scooter-rider';
import { RentalScooters } from '../../world/vehicles/rental-scooters';
import { ScooterSounds } from '../../audio/scooter-sounds';
import { drawScootersOnMap, labelScooterButtons, scooterHelp } from '../../ui/scooter-help';

export const rentalScooters = {};

const DRAW_DISTANCE_M = { gut: 170, mittel: 120, niedrig: 75 };

// Calls visit(x1, z1, x2, z2, kind) for every piece of street, path and track around a place
function visitWays(tramTracks, halfWidths) {
  const visitTile = (tile, visit) => {
    if (!tile?.ground) return;
    const visitLine = (points, kind) => {
      for (let i = 2; i < points.length; i += 2) {
        const [x1, z1, x2, z2] = points.slice(i - 2, i + 2);
        visit(tile.cx + x1 / 100, tile.cz + z1 / 100, tile.cx + x2 / 100, tile.cz + z2 / 100, kind);
      }
    };
    for (const [, kind, , , points] of tile.roads) visitLine(points, kind.replace('_link', ''));
    for (const [, points] of tile.rails) visitLine(points, 'rail');
  };
  return (centreX, centreZ, radius, visit) => {
    for (const track of tramTracks) {
      for (let i = 2; i < track.length; i += 2)
        visit(track[i - 2], track[i - 1], track[i], track[i + 1], 'tram');
    }
    for (const [, points, isBridge, kind] of data) {
      if (isBridge || !halfWidths[kind]) continue;
      for (let i = 1; i < points.length; i++) visit(...points[i - 1], ...points[i], kind);
    }
    for (const tileName of tilesAround(centreX, centreZ, radius))
      visitTile(districts.tiles.get(tileName), visit);
  };
}

function surfaceAt(x, z) {
  const tile = inCore(x, z) ? null : districts.tiles.get(tileKey(x, z));
  if (!tile?.ground) return '';
  const tileX = (x - tile.cx) * 100;
  const tileZ = (z - tile.cz) * 100;
  let surface = '';
  for (const [kind, rings] of tile.areas) {
    if (rings.filter((ring) => inRing(ring, tileX, tileZ)).length % 2) surface = kind;
  }
  return surface;
}

function isOnBridgeOrUnderpass(x, z) {
  const level = levelAt(x, z);
  if (!level) return false;
  return (
    inHole(level, x, z) ||
    level.strips.some((strip) => stripHeight(strip, x, z) !== null) ||
    level.walls.some((wall) => inRect(wall, x, z))
  );
}

function parkingGround(SCOOTER) {
  const { parking, tramTracks, liveries } = content.scooters;
  return {
    parking,
    halfLength: SCOOTER.hl,
    width: SCOOTER.wid,
    firstLivery: liveries[0].share,
    gapAt,
    groundAt: (x, z) => game.ground(x, z),
    isOutside: outside,
    isInOldTown: inCore,
    isOnBridgeOrUnderpass,
    surfaceAt,
    oldTownLanes: segs
      .filter((lane) => lane.lane && inCore(lane.x[0], lane.z[0]))
      .flatMap((lane) => Array.from(lane.x, (laneX, i) => [laneX, lane.z[i]])),
    visitWays: visitWays(tramTracks, parking.halfWidths),
    dice,
    busStops: BUS_STOPS,
  };
}

function createLooks(isDetailed) {
  const { liveries, model } = content.scooters;
  const shapes = createShapes({ box: cube, ball }, isDetailed);
  const material = new T.MeshStandardMaterial({
    map: tex(LETTERING_SIZE.width, LETTERING_SIZE.height, paintLettering(content.scooters)),
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.5,
    metalness: 0.05,
  });
  const geometries = liveries.map((livery, index) =>
    createGeometries(model, livery, index, shapes, isDetailed),
  );
  const parked = createParkedScooters(
    geometries,
    { scooter: material, shadow: blob },
    S,
    isDetailed ? 140 : 60,
  );
  const ridden = createRiddenScooter(geometries[0], material, model, shadow);
  S.add(ridden.group);
  return { geometries, parked, ridden };
}

function addControls(scooters, sounds, SCOOTER) {
  const { texts } = content.scooters;
  // A scooter has no car radio. This file loads before radio.js, so its key never arrives there
  addEventListener('keydown', (event) => {
    if (event.code === 'KeyT' && scooters.isScooter(game.ride)) event.stopImmediatePropagation();
  });
  const nearby = () => {
    if (scooters.isScooter(game.ride)) return 'riding';
    const isBeside =
      !game.drive && document.getElementById('big').hidden && scooters.isScooter(nearVehicle());
    return isBeside ? 'beside' : 'none';
  };
  const helpForOthers = game.busHelp;
  game.busHelp = () => scooterHelp(texts, nearby()) ?? helpForOthers();
  const labelButtonsForOthers = game.busButtons;
  game.busButtons = (enterButton, secondButton) => {
    labelButtonsForOthers(enterButton, secondButton);
    labelScooterButtons(texts, nearby(), {
      enter: enterButton,
      horn: document.querySelector('#tc .bN'),
      radio: document.querySelector('#tc .bT'),
    });
  };
  const riding = () => ({ speed: game.v, topSpeed: SCOOTER.top, isPushing: key('KeyW', 'ArrowUp') });
  rentalScooters.hum = (isOn) => sounds.hum(isOn, riding());
  rentalScooters.ring = () => sounds.ring();
  rentalScooters.lockSound = (isRented) => sounds.lock(isRented);
  rentalScooters.drawOnMap = (canvas) => {
    if (!game.drive) drawScootersOnMap(canvas, scooters.list, game);
  };
}

export function setup() {
  const { vehicle, model } = content.scooters;
  const SCOOTER = {
    ...vehicle,
    key: 'scooter',
    kind: 'scooter',
    bit: 0,
    standing: true,
    hl: vehicle.len / 2,
    hw: vehicle.wid / 2,
    rear: vehicle.len / 2,
  };
  VEHICLES.scooter = SCOOTER;
  const isDetailed = DETAIL.big;
  const looks = createLooks(isDetailed);
  const world = {
    type: SCOOTER,
    player: game,
    tiles: () => districts.tiles,
    tileDistance,
    tilesAround,
    isGroundLoaded: (x, z) => inCore(x, z) || !!districts.tiles.get(tileKey(x, z))?.ground,
    fleet,
    placeVehicle,
    now: () => performance.now(),
    drawDistance: DRAW_DISTANCE_M[LEVEL],
    searchBudget: isDetailed ? 3 : 2,
  };
  const scooters = new RentalScooters(world, looks, parkingGround(SCOOTER));
  const rider = createRiderPose(looks.ridden, hero, model);
  rentalScooters.update = () => scooters.update();
  // Called after the vehicles got their position. Returns false when the player is not on a scooter
  rentalScooters.poseRider = (dt) => {
    if (!scooters.isScooter(game.ride)) {
      rider.reset();
      return false;
    }
    const isBraking = key('Space');
    rider.pose(dt, {
      steer: game.steerNow,
      speed: game.v,
      isBraking,
      isPushing: !isBraking && key('KeyW', 'ArrowUp'),
    });
    heroShadow.position.y = -9;
    return true;
  };
  const sounds = new ScooterSounds({
    context: () => audio,
    effects: () => sfxBus,
    isPlaying: playing,
    isPhone: () => !!phone,
    gainNode,
    tone: (target, note) =>
      tone(target, note.wave, note.frequency, note.at, note.duration, note.volume, note.envelope),
    burst: (target, noise) =>
      burst(target, noise.at, noise.duration, noise.volume, noise.filter, noise.frequency, noise.quality),
  });
  addControls(scooters, sounds, SCOOTER);
  // Read by the test scripts
  rentalScooters.list = scooters.list;
}
