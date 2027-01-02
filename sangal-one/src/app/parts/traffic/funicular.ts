// The ride with the Mühleggbahn from the valley station to St. Georgen. Content: content/2027/muehlegg.json
import { Vector3, type CubicBezierCurve3 } from 'three';
import { createRandom } from '../../../shared/random';
import { rideMoment } from '../../../domain/transit/funicular';
import { createRideCar, type RideCar } from '../../../world/places/muehlegg/ride/car-model';
import { createRidePath } from '../../../world/places/muehlegg/ride/path';
import { createRideTunnel, type RideTunnel } from '../../../world/places/muehlegg/ride/tunnel';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Layer of what is still drawn inside the tunnel, the city is not */
const TUNNEL_LAYER = 1;
/** The tube ends this far before the end of the way, behind the upper station */
const STATION_M = 8;
/** The tube starts this far before the mouth and the camera enters and leaves it this far from its ends */
const MOUTH_M = 1;
const EDGE_M = 2;
/** After the ride the car comes back down once the player is this far away */
const RETURN_M = 60;
/** A player who is somewhere else has jumped by the map */
const JUMPED_M = 4;
const EYE = new Vector3(0, 1.65, -0.9);
const TURN_SPEED = 1.78;
/** Its own numbers, so that painting the tunnel does not change the pictures painted later */
const PICTURE_SEED = 1893;

export let riding = false;
let outside = false;
let isAtTop = false;
let elapsed = 0;
let travelled = 0;
let path: CubicBezierCurve3;
let length: number;
/** Metres along the way where the tube starts and ends */
let tube: readonly [number, number];
let car: RideCar;
let tunnel: RideTunnel | undefined;
/** Direction of the player when getting in: looking around is measured from it */
let heading = 0;
let expected = { x: 0, z: 0 };

const ride = () => content.muehlegg.ride;

/** Puts the car `metres` along the way */
function placeCar(metres: number): void {
  const share = Math.max(0, Math.min(1, metres / length));
  const along = path.getTangentAt(share);
  car.group.position.copy(path.getPointAt(share));
  const slope = Math.atan2(along.y, Math.hypot(along.x, along.z));
  car.group.rotation.set(-slope, Math.atan2(along.x, along.z), 0, 'YXZ');
  car.group.updateMatrixWorld();
}

function followCar(): void {
  const { x, z } = car.group.position;
  expected = { x, z };
  Object.assign(game, { x, z, v: 0 });
}

export const isNear = (): boolean => {
  const [x, z] = ride().board;
  return !riding && !game.drive && !isAtTop && Math.hypot(game.x - x, game.z - z) < ride().reach;
};

function board(): void {
  tunnel ??= createTunnel();
  riding = true;
  outside = false;
  elapsed = 0;
  travelled = 0;
  heading = game.a;
  game.pitch = 0;
  game.keys = {};
  followCar();
  parts.vehicles.say(ride().texts.board);
  parts.sound.sfxDoor();
}

/** The key to get in. True if the funicular took it */
export function use(): boolean {
  if (riding) parts.vehicles.say(ride().texts.wait);
  else if (isNear()) board();
  else return false;
  return true;
}

export function toggleView(): void {
  outside = !outside;
  game.a = heading;
  game.pitch = 0;
}

export function help(): string {
  const { texts } = ride();
  if (riding) return texts.riding.replace('{view}', outside ? texts.viewInside : texts.viewOutside);
  return isNear() ? texts.offer : '';
}

function leaveCamera(): void {
  parts.renderer.C.layers.set(0);
}

function arrive(): void {
  const [x, z, angle] = ride().exit;
  riding = false;
  isAtTop = true;
  leaveCamera();
  parts.decks.levelReset();
  Object.assign(game, { x, z, a: angle, v: 0, pitch: 0.06, camDistance: 0, keys: {} });
  parts.vehicles.say(ride().texts.arrived);
  parts.sound.sfxDoor();
}

/** A jump by the map or a restart ends the ride */
function cancel(): void {
  riding = false;
  isAtTop = false;
  leaveCamera();
  car.setDoors(1);
  placeCar(0);
}

/** One step of the ride, `turn` is -1, 0 or 1 from the keys */
export function advance(dt: number, turn: number): void {
  if (Math.hypot(game.x - expected.x, game.z - expected.z) > JUMPED_M) {
    cancel();
    return;
  }
  elapsed += dt;
  game.a += turn * dt * TURN_SPEED;
  const moment = rideMoment(ride(), elapsed);
  travelled = moment.progress * length;
  car.setDoors(moment.doors);
  placeCar(travelled);
  tunnel?.light(travelled);
  followCar();
  if (moment.isOver) arrive();
}

/** The car waits in the valley station again once nobody is near it at the top */
export function idle(): void {
  if (riding || !isAtTop) return;
  const [x, z] = ride().exit;
  if (Math.hypot(game.x - x, game.z - z) < RETURN_M) return;
  isAtTop = false;
  placeCar(0);
}

export function placeRideCamera(): void {
  const camera = parts.renderer.C;
  const [from, to] = tube;
  const isDeep = travelled > from + EDGE_M && travelled < to - EDGE_M;
  camera.layers.set(isDeep ? TUNNEL_LAYER : 0);
  if (tunnel) tunnel.group.visible = isDeep;
  // Outside only in the open, in the tunnel the view is from the cabin
  if (outside && travelled <= from + EDGE_M) {
    camera.position.copy(car.group.localToWorld(new Vector3(-7, 4, -7)));
    camera.lookAt(car.group.localToWorld(new Vector3(0, 1.2, 0.5)));
  } else {
    camera.position.copy(car.group.localToWorld(EYE.clone()));
    const { x, y } = car.group.rotation;
    camera.rotation.set(-x * 0.7 + game.pitch, y + Math.PI - (game.a - heading), 0, 'YXZ');
  }
  parts.renderer.sky.position.copy(camera.position);
  parts.trees.leafClear.value = 0.5;
}

function createTunnel(): RideTunnel {
  const made = createRideTunnel(path, tube, createRandom(PICTURE_SEED));
  made.group.traverse((item) => {
    item.layers.enable(TUNNEL_LAYER);
  });
  made.group.visible = false;
  parts.renderer.S.add(made.group);
  return made;
}

export function setup(): void {
  const { way, arrival } = ride();
  path = createRidePath(way, arrival);
  length = path.getLength();
  const mouth = new Vector3(...way[1]).distanceTo(new Vector3(...way[0]));
  tube = [mouth - MOUTH_M, length - STATION_M];
  car = createRideCar(parts.muehlegg.carMaterials);
  car.group.traverse((item) => {
    item.layers.enable(TUNNEL_LAYER);
  });
  // The lights of the city also light the car in the tunnel
  parts.renderer.S.traverse((item) => {
    if ('isLight' in item) item.layers.enable(TUNNEL_LAYER);
  });
  parts.renderer.S.add(car.group);
  car.setDoors(1);
  placeCar(0);
}
