// SANGAL ONE · Fahrzeuge: Adapter zu domain/traffic und world/vehicles. Typen, Modelle, Ein- und Aussteigen, Fahren
// Typen, Lacke und Busse stehen in content/2027/road-vehicles.json
import { releaseTraffic } from '../../../domain/traffic/path';
import { parts } from '../parts';
import * as T from 'three';
import { game } from '../core/state';
import { content } from '../core/loaded-data';
import {
  createVehicleTypes,
  rectDistance,
  rectsMeet as meet,
  beyond as reach,
} from '../../../domain/traffic/vehicle';
import {
  findStepOut,
  isPoseFree,
  meetsVehicle as meets,
  nearestVehicle,
} from '../../../domain/traffic/fleet';
import { drive } from '../../../domain/traffic/driving';
import { createBodywork, PLATE_COUNT } from '../../../world/vehicles/bodywork';
import { createCarBody as carBody } from '../../../world/vehicles/car-body';
import { createVanBody as vanBody } from '../../../world/vehicles/van-body';
import { createBusBody } from '../../../world/vehicles/bus-body';
import { paintNumberPlates } from '../../../world/vehicles/number-plates';
import { placeOnGround, VEHICLE_SIGHT_M } from '../../../world/vehicles/vehicle-pose';

// Direkt weitergereicht, damit es sie schon gibt, wenn andere Dateien sie beim Laden brauchen
export { rectDistance } from '../../../domain/traffic/vehicle';
export { createCarBody as carBody } from '../../../world/vehicles/car-body';
export { createVanBody as vanBody } from '../../../world/vehicles/van-body';
export { busPlan } from '../../../world/vehicles/bus-body';
export { GLASS, DARK, LAMP, TAIL, AMBER } from '../../../world/vehicles/car-body';
export let paintwork, WHEEL, BUS_LOOKS, carCount, rideMsgEnd, ownCar, sayBox, groundHeight;
export let BUS_RED, BUS_BLACK, BUS_WHITE, BUS_GREY, POST_YELLOW, CAR_PAINTS, VAN_PAINTS;
export const VEHICLES = {};
export const PLATES = PLATE_COUNT;
// Alte Schreibweise für railway.js: block(Farbe, x, y, z, Breite, Höhe, Tiefe, Neigung)
export function bodywork(number = 0) {
  const b = createBodywork(number);
  return {
    ...b,
    block: (color, x, y, z, a, h, d, rx = 0) => b.block(color, [x, y, z], [a, h, d], rx),
    pair: (color, x, y, z, a, h, d, rx = 0) => b.pair(color, [x, y, z], [a, h, d], rx),
    done: b.finish,
  };
}
const looks = () => content.roadVehicles;
const lookName = (t) => looks().busLookOf[t.kind] ?? 'hess';
export const lookOf = (t) => BUS_LOOKS[lookName(t)];
export function busBody(t, part = 0) {
  return createBusBody(t, { look: lookOf(t), name: lookName(t), colors: looks().busColors }, part);
}
export const bodies = {};
// Autos haben eine eigene Karosserie, weil die Nummer darauf steht; Busse teilen sie, ihre Nummer klebt fitBus auf
export function bodyOf(t) {
  if (t.bit == 4) return (bodies[t.kind] ||= busBody(t));
  let n = carCount++,
    own = looks().ownCar;
  return t.kind == own.type
    ? carBody(t, own.paint, own.plate)
    : t.key == 'van'
      ? vanBody(t, VAN_PAINTS[n % VAN_PAINTS.length], n * 7 + 1)
      : carBody(t, CAR_PAINTS[n % CAR_PAINTS.length], n * 7 + 1);
}
export const fleet = [];
export function addVehicle(key, i, X, Z, A, group) {
  let t = VEHICLES[key],
    o = new T.Mesh(bodyOf(t, i), paintwork);
  group ||= new T.Group();
  parts.renderer.S.add(group);
  group.clear();
  group.add(o);
  parts.people.shadow(group, t.wid * 1.7, t.hl * 2.56);
  let ve = { type: t, group, x: X, z: Z, a: A, v: 0, ai: null, left: 0 };
  fleet.push(ve);
  if (t.bit == 4) parts.busRides.fitBus(ve);
  return ve;
}
export function vehicleHit(X, Z, r) {
  for (let ve of fleet)
    if (
      ve !== game.ride &&
      parts.decks.sameHeight(ve.y) &&
      Math.abs(ve.x - X) < 8 &&
      Math.abs(ve.z - Z) < 8 &&
      rectDistance(ve, X, Z) < r &&
      rectDistance(ve, X, Z) < rectDistance(ve, game.x, game.z)
    )
      return true;
  return false;
}
export function rectsMeet(X, Z, A, hl, hw, ve, pad = 0) {
  return meet({ x: X, z: Z, a: A, hl, hw }, ve, pad);
}
export function meetsVehicle(me, X, Z, A, pad = 0) {
  return meets(fleet, me, { x: X, z: Z, a: A }, pad);
}
export function beyond(t, X, Z, A) {
  return reach(t, { x: X, z: Z, a: A }, parts.districts.districts.area);
}
const surroundings = {
  get area() {
    return parts.districts.districts.area;
  },
  gapAt: (...place) => parts.traffic.gapAt(...place),
  isSolid: (...place) => parts.player.solid(...place),
  get posts() {
    return parts.trees.collisions;
  },
  isPostReachable: (me, u, w) => me !== game.ride || parts.decks.sameLevel(u, w),
  fleet,
};
export function poseFree(me, X, Z, A) {
  return isPoseFree(me, { x: X, z: Z, a: A }, surroundings);
}
const drivingWorld = {
  isFree: (X, Z, A) => poseFree(game.ride, X, Z, A),
  clearPeople: (X, Z, A) => parts.reactions.clearPeople(game.ride, X, Z, A),
  bump,
};
// Ein Zeitschritt am Steuer
export function driveVehicle(dt, move, turn) {
  if (!game.ride) game.ride = ownCar;
  if (game.passenger) return game.rideAlong(dt);
  drive(game, game.ride.type, dt, { move, turn, isBraking: parts.input.key('Space') }, drivingWorld);
  if (!dt) return;
  game.ride.x = game.x;
  game.ride.z = game.z;
  game.ride.a = game.a;
  game.ride.v = game.v;
}
export function bump(s) {
  if (typeof parts.sound.sfxBump === 'function') parts.sound.sfxBump(s);
}
// Ein- und Aussteigen
export function nearVehicle() {
  if (game.drive) return game.ride;
  return nearestVehicle(fleet, game, (ve) => parts.decks.sameHeight(ve.y) && !parts.player.hit(ve.x, ve.z));
}
// Steht das Fahrzeug direkt neben einem, geht Einsteigen vor Ladentür
export function vehicleFirst() {
  let ve = nearVehicle();
  return !!ve && rectDistance(ve, game.x, game.z) < 1.5;
}
export function leaveRide() {
  if (!game.ride) return;
  if (game.passenger) {
    game.passenger = game.ride = null;
    return;
  }
  game.ride.v = 0;
  game.ride.left = performance.now();
  if (game.ride === ownCar) {
    game.cx = game.ride.x;
    game.cz = game.ride.z;
    game.ca = game.ride.a;
  }
  game.ride = null;
  game.slide = game.steerNow = 0;
}
// Auf die erste freie Stelle neben dem Fahrzeug treten: [nach vorne,nach rechts]
export function stepOut(spots) {
  let spot = findStepOut(
    game,
    spots,
    (X, Z) =>
      ![-0.3, 0.3].some((r) => parts.player.hit(X + r, Z - 0.3) || parts.player.hit(X + r, Z + 0.3)) &&
      !parts.trees.collisions.some(([u, w, k]) => Math.hypot(u - X, w - Z) < k + 0.3) &&
      !fleet.some((o) => rectDistance(o, X, Z) < 0.3),
  );
  if (!spot) return false;
  game.x = spot.x;
  game.z = spot.z;
  return true;
}
export function toggleRide(wheel) {
  if (game.passenger) return game.askOff();
  if (game.drive) {
    let ve = game.ride || ownCar,
      { hl, hw } = ve.type;
    game.drive = false;
    leaveRide();
    // Zuerst links hinaus (Fahrertür), sonst rechts, hinten oder vorne
    stepOut([
      [hl * 0.3, -hw - 0.75],
      [hl * 0.3, hw + 0.75],
      [-hl * 0.5, -hw - 0.6],
      [-hl * 0.5, hw + 0.6],
      [-hl - 0.8, 0],
      [hl + 0.8, 0],
    ]);
    game.pitch = 0;
    game.v = 0;
    say(ve.type.name + ' parkiert');
    if (ve.type.standing) parts.scooters.rentalScooters.lockSound(false);
    else if (typeof parts.sound.sfxDoor === 'function') parts.sound.sfxDoor();
    return;
  }
  let ve = nearVehicle();
  if (!ve) return;
  if (ve.type.bit == 4 && ve.ai && !wheel) return game.boardBus(ve);
  if (ve.ai) releaseTraffic(ve);
  game.ride = ve;
  game.drive = true;
  game.x = ve.x;
  game.z = ve.z;
  game.a = ve.a;
  game.v = game.slide = game.steerNow = 0;
  game.pitch = ve.type.standing ? -0.2 : -0.24;
  say(ve === ownCar ? 'Dein Wagen' : ve.type.name + ' ausgeliehen');
  if (ve.type.standing) parts.scooters.rentalScooters.lockSound(true);
  else if (typeof parts.sound.sfxDoor === 'function') parts.sound.sfxDoor();
}
export function say(text) {
  sayBox.textContent = text;
  sayBox.classList.add('on');
  clearTimeout(rideMsgEnd);
  rideMsgEnd = setTimeout(() => sayBox.classList.remove('on'), 2200);
}
// Der eigene Wagen steht, wo man ihn verlassen hat; der gefahrene folgt der Spielfigur
function keepRidesInPlace() {
  if (game.drive && !game.ride) {
    game.ride = ownCar;
    game.ride.x = game.x;
    game.ride.z = game.z;
    game.ride.a = game.a;
  }
  if (!game.drive && game.ride) leaveRide();
  if (game.ride === ownCar) {
    game.cx = game.x;
    game.cz = game.z;
    game.ca = game.a;
  } else if (game.ride) {
    game.ride.x = game.x;
    game.ride.z = game.z;
    game.ride.a = game.a;
  }
  let [x, z, a] = game.ride !== ownCar ? [game.cx, game.cz, game.ca] : [game.x, game.z, game.a];
  ownCar.x = x;
  ownCar.z = z;
  ownCar.a = a;
}
// Wer zu Fuss in ein Fahrzeug gerät, wird zur Seite geschoben
function pushPlayerAside() {
  for (let ve of fleet)
    if (ve.ai && parts.decks.sameHeight(ve.y) && rectDistance(ve, game.x, game.z) < 0.25) {
      let s = Math.sin(ve.a),
        c = Math.cos(ve.a),
        q = (game.x - ve.x) * c + (game.z - ve.z) * s,
        m = (q < 0 ? -1 : 1) * (ve.type.hw + 0.28) - q,
        X = game.x + c * m,
        Z = game.z + s * m;
      if (!parts.player.hit(X, Z)) {
        game.x = X;
        game.z = Z;
      }
    }
}
export function lifeStep(dt) {
  keepRidesInPlace();
  document.documentElement.classList.toggle('driving', !!game.ride);
  parts.traffic.trafficStep(dt);
  if (!game.drive) pushPlayerAside();
  parts.scooters.rentalScooters.update();
  for (let ve of fleet) if (ve.tails) parts.busRides.pullTails(ve);
  for (let ve of fleet) placeVehicle(ve);
  parts.busRides.foldBellows();
}
export function placeVehicle(ve) {
  parts.decks.trackVehicle(ve);
  let isRide = ve === game.ride;
  placeOnGround(ve.group, ve, (X, Z) => parts.decks.wheelHeight(ve, X, Z), {
    isShown:
      isRide ||
      Math.hypot(ve.x - parts.renderer.C.position.x, ve.z - parts.renderer.C.position.z) < VEHICLE_SIGHT_M,
    lean: isRide ? Math.max(-0.06, Math.min(0.06, game.slide * 0.014)) : 0,
  });
}
export function setup() {
  const looked = looks();
  Object.assign(VEHICLES, createVehicleTypes(looked.types));
  ({
    red: BUS_RED,
    black: BUS_BLACK,
    white: BUS_WHITE,
    grey: BUS_GREY,
    yellow: POST_YELLOW,
  } = looked.busColors);
  CAR_PAINTS = looked.carPaints;
  VAN_PAINTS = looked.vanPaints;
  paintwork = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.38,
    metalness: 0.08,
  });
  paintwork.map = parts.renderer.tex(1024, 1024, paintNumberPlates(looked.plates), true);
  WHEEL = new T.CylinderGeometry(0.5, 0.5, 1, 22);
  BUS_LOOKS = looked.busLooks;
  carCount = 0;
  game.ride = null;
  game.slide = 0;
  game.steerNow = 0;
  rideMsgEnd = 0;
  ownCar = addVehicle(looked.ownCar.type, 0, game.cx, game.cz, game.ca, parts.people.car);
  sayBox = document.createElement('div');
  sayBox.id = 'say';
  document.body.append(sayBox);
  groundHeight = game.ground;
}
