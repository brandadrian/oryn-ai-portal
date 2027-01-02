// SANGAL ONE · Linienbusse: Anbindung der Linien, Haltestellen, Gelenke und des Mitfahrens ans Spiel
// Die Regeln stehen in domain/transit und app/transit, die Anzeigen in world/vehicles und ui/transit; hier wird nur verdrahtet
import { game } from '../core/state.js';
import { content } from '../core/loaded-data.js';
import { createBusLines } from '../../domain/transit/bus-route';
import { pullTails as pullTailParts } from '../../domain/transit/bus-riding';
import { BusFitter } from '../../world/vehicles/bus-fit';
import { BusLines } from '../../app/transit/bus-lines';
import { BusStops } from '../../app/transit/bus-stops';
import { BusTurner } from '../../app/transit/bus-turnback';
import { BusRide } from '../../app/transit/bus-ride';
import { BusLineBox } from '../../ui/transit/bus-line-box';
import { C, S, sky, tex } from '../core/renderer.js';
import {
  BUS_LOOKS,
  PLATES,
  bodies,
  busBody,
  fleet,
  lookOf,
  nearVehicle,
  paintwork,
  rectDistance,
  say,
  stepOut,
  toggleRide,
} from './vehicles.js';
import { hero, shadow } from '../people/people.js';
import { AHEAD, driveTraffic, extendPath, onPath, px_, pz_, releaseTraffic, segs } from './traffic.js';
import { sfxDoor } from '../audio/sound.js';
import { lastLook } from '../ui/input.js';
import { leafClear } from '../city/trees.js';

export let fitBus, pullTails, foldBellows, boardLine, followLine, busStops, busLines, forceLine;
export let BUS_KINDS;
export function setup() {
  BUS_KINDS = content.buses.kinds;
  const texts = content.buses.texts,
    said = (text, line) => text.replace('{ref}', line.ref).replace('{destination}', line.dest);
  game.passenger = null;
  game.busInside = false;
  // Die Linien liegen als Weg x,z mit Strecke at; Haltestellen haben ihre Stelle s auf dem Weg
  const lines = createBusLines(content.buses).map((L) => ({
    ...L,
    dest: L.destination,
    stops: L.stops.map((h) => ({ ...h, s: h.at })),
  }));
  const fitter = new BusFitter({
      scene: S,
      bodyCache: bodies,
      buildBody: (type, part) => busBody(type, part),
      paintwork: () => paintwork,
      plates: () => paintwork.map.image,
      plateCount: PLATES,
      isHess: (type) => lookOf(type) === BUS_LOOKS.hess,
      signTexture: () => tex(1024, 512, () => {}, true),
      shadow: (parent, width, depth) => shadow(parent, width, depth),
      addToFleet: (tail) => fleet.push(tail),
    }),
    route = new BusLines(
      lines,
      BUS_KINDS,
      () => Math.random(),
      (ve, line) => fitter.paint(ve, line),
    ),
    chime = () => {
      if (typeof sfxDoor === 'function') sfxDoor();
    },
    pointOnPath = (path, at) => {
      onPath(path, at);
      return { x: px_, z: pz_ };
    },
    box = new BusLineBox(document.body, document),
    stops = new BusStops(
      {
        player: game,
        get lookAhead() {
          return AHEAD;
        },
        pointOnPath,
        rectDistance: (ve, x, z) => rectDistance(ve, x, z),
        say: (text) => say(text),
        chime,
        random: () => Math.random(),
      },
      route,
      texts,
      said,
    ),
    turner = new BusTurner(
      {
        get roads() {
          return segs;
        },
        get fleet() {
          return fleet;
        },
        releaseTraffic: (ve) => releaseTraffic(ve),
        pointOnPath,
        extendPath: (ve) => extendPath(ve),
        say: (text) => say(text),
        flashTurn: () => box.flashTurn(),
      },
      route,
      texts,
      said,
    ),
    root = document.documentElement.classList,
    ride = new BusRide(
      {
        player: game,
        say: (text) => say(text),
        chime,
        driveTraffic: (ve, dt) => driveTraffic(ve, dt),
        stepOut: (spots) => stepOut(spots),
        takeWheel: () => toggleRide(true),
        nearVehicle: () => nearVehicle(),
        isMapOpen: () => !document.getElementById('big').hidden,
        lastLook: () => lastLook,
        now: () => performance.now(),
        placeCamera: (ve, [x, y, z], pitch, yaw) => {
          C.position.set(x, y, z);
          ve.group.updateMatrixWorld();
          ve.group.localToWorld(C.position);
          C.rotation.set(pitch + ve.group.rotation.x, yaw, 0, 'YXZ');
        },
        setInsideView: () => {
          sky.position.copy(C.position);
          leafClear.value = 1;
          hero.group.visible = false;
        },
        markRiding: (isRiding) => root.toggle('riding', isRiding),
        turnBack: (ve) => turner.turnBack(ve),
      },
      route,
      texts,
      box,
      said,
    );

  // Bus ausrüsten: Anzeigen und die Teile hinter den Gelenken
  fitBus = (ve) => {
    ve.line = null;
    fitter.fit(ve);
  };
  // Jeder Wagenteil wird an seinem Gelenk gezogen, die Achse läuft nach
  pullTails = (ve) => pullTailParts({ x: ve.x, z: ve.z, a: ve.a, v: ve.v, halfLength: ve.type.hl }, ve.tails);
  foldBellows = () => fitter.foldBellows(fleet);
  boardLine = (ve, X, Z, A, any) => route.board(ve, { x: X, z: Z, heading: A }, any);
  followLine = (ve, exits) => route.follow(ve, exits);
  forceLine = (ve, L, s) => route.setLine(ve, L, s);
  busStops = (ve, limit, dt) => stops.update(ve, limit, dt);
  busLines = lines;

  game.boardBus = (ve) => ride.board(ve);
  game.askOff = () => ride.askOff();
  game.rideAlong = (dt) => ride.rideAlong(dt);
  game.insideCamera = () => ride.insideCamera();
  game.secondRide = () => ride.secondRide();
  game.busHelp = () => ride.help();
  game.busButtons = (e, f) => ride.buttons(e, f);
  setInterval(() => ride.updateDisplay(), BusRide.TICK_MS);
}
