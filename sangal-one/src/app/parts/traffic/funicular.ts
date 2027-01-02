// The Mühleggbahn between the old town and St. Georgen: ride, call button and displays. Content: content/2027/muehlegg.json
import { Vector3, type CubicBezierCurve3 } from 'three';
import { createRandom } from '../../../shared/random';
import type { FunicularMotion } from '../../../audio/funicular-sound';
import { FunicularLine, otherStation, type Station, type Trip } from '../../../domain/transit/funicular';
import { createRideCar, type RideCar } from '../../../world/places/muehlegg/ride/car-model';
import { createRideDisplay, type RideDisplay } from '../../../world/places/muehlegg/ride/display';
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
/** The car is heard this far away */
const HEARD_M = 45;
const DISPLAY_M = 1.1;
const STATIONS = ['valley', 'top'] as const;
/** A player who is somewhere else has jumped by the map */
const JUMPED_M = 4;
/** The floor of a station may be this much higher than the middle of the inclined car */
const FLOOR_RISE_M = 0.6;
/** Behind the middle of the car, seen in the direction of the ride */
const EYE = { height: 1.65, back: 0.9 };
const TURN_SPEED = 1.78;
/** Its own numbers, so that painting the tunnel does not change the pictures painted later */
const PICTURE_SEED = 1893;

export let riding = false;
let outside = false;
/** 1 uphill, -1 downhill */
let direction = 1;
/** Share of the full speed */
let speed = 0;
let line: FunicularLine;
const displays = new Map<Station, RideDisplay>();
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

/** The station the player stands at on foot */
function stationHere(): Station | null {
  if (riding || game.drive) return null;
  const { stations } = ride();
  return (
    STATIONS.find((name) => {
      const { board, reach } = stations[name];
      return Math.hypot(game.x - board[0], game.z - board[1]) < reach;
    }) ?? null
  );
}

export const isNear = (): boolean => stationHere() !== null;

const nameOf = (station: Station): string => ride().stations[station].name;

function board(from: Station): void {
  if (!line.ride()) return;
  tunnel ??= createTunnel();
  riding = true;
  outside = false;
  direction = from === 'valley' ? 1 : -1;
  heading = game.a;
  game.pitch = 0;
  game.keys = {};
  followCar();
  parts.vehicles.say(ride().texts.board.replace('{to}', nameOf(otherStation(from))));
  parts.sound.sfxFunicularDoor(1);
}

/** The key to get in or to call the car. True if the funicular took it */
export function use(): boolean {
  const { texts } = ride();
  const station = stationHere();
  if (riding) parts.vehicles.say(texts.wait);
  else if (!station) return false;
  else if (line.isWaitingAt(station)) board(station);
  else if (line.call(station)) parts.vehicles.say(texts.called);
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
  const station = stationHere();
  if (!station) return '';
  if (line.isWaitingAt(station)) return texts.offer.replace('{to}', nameOf(otherStation(station)));
  return line.trip ? texts.coming.replace('{seconds}', String(line.secondsLeft)) : texts.call;
}

function updateDisplays(): void {
  const { texts } = ride();
  const { trip } = line;
  for (const [station, display] of displays) {
    if (trip)
      display.show(
        trip.to === station
          ? texts.displayComing.replace('{seconds}', String(line.secondsLeft))
          : texts.displayLeaving,
      );
    else display.show(line.isWaitingAt(station) ? texts.displayReady : texts.displayAway);
  }
}

function leaveCamera(): void {
  parts.renderer.C.layers.set(0);
}

function arrive({ to }: Trip): void {
  const [x, z, angle] = ride().stations[to].exit;
  riding = false;
  leaveCamera();
  parts.decks.arriveAt(x, z, car.group.position.y + FLOOR_RISE_M);
  Object.assign(game, { x, z, a: angle, v: 0, pitch: 0.06, camDistance: 0, keys: {} });
  parts.vehicles.say(nameOf(to));
}

/** 1 in the car, less the further away it is */
const loudness = (): number =>
  riding ? 1 : parts.sound.nearness(car.group.position.x, car.group.position.z, HEARD_M);

/** What is heard of the car, null while it stands */
export const motion = (): FunicularMotion | null => (line.trip ? { speed, level: loudness() } : null);

/** A jump by the map or a restart ends the ride */
function endAfterJump(): void {
  if (!riding || Math.hypot(game.x - expected.x, game.z - expected.z) <= JUMPED_M) return;
  riding = false;
  line.cancel();
  leaveCamera();
}

/** Moves car and doors on. Returns the trip that ended with this step */
function moveCar(dt: number): Trip | null {
  const { seconds, doorSeconds, rampSeconds } = ride().times[riding ? 'ride' : 'call'];
  const { height, doors, arrived } = line.update(dt);
  const before = travelled;
  travelled = height * length;
  const fullSpeed = length / (seconds - 2 * doorSeconds - rampSeconds);
  if (dt > 0) speed = Math.min(1, Math.abs(travelled - before) / dt / fullSpeed);
  car.setDoors(doors);
  if (travelled !== before) placeCar(travelled);
  return arrived;
}

/** One step of the car, `turn` of the passenger is -1, 0 or 1 from the keys */
export function advance(dt: number, turn: number): void {
  endAfterJump();
  const arrived = moveCar(dt);
  updateDisplays();
  if (arrived) parts.sound.sfxFunicularDoor(loudness());
  if (!riding) return;
  game.a += turn * dt * TURN_SPEED;
  tunnel?.light(travelled, direction);
  followCar();
  if (arrived) arrive(arrived);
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
    camera.position.copy(car.group.localToWorld(new Vector3(0, EYE.height, -EYE.back * direction)));
    const { x, y } = car.group.rotation;
    const ahead = direction > 0 ? Math.PI : 0;
    camera.rotation.set(-x * 0.7 * direction + game.pitch, y + ahead - (game.a - heading), 0, 'YXZ');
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
  const { way, arrival, times, stations } = ride();
  line = new FunicularLine(times);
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
  for (const station of STATIONS) {
    const display = createRideDisplay(stations[station].display, DISPLAY_M);
    displays.set(station, display);
    parts.renderer.S.add(display.group);
  }
  updateDisplays();
  car.setDoors(1);
  placeCar(0);
}
