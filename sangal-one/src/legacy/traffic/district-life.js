// SANGAL ONE · Leben in den Quartieren: Adapter zu domain/traffic. Verkehr und Passanten folgen der Spielfigur
// aus der Altstadt hinaus, dazu Laternen und parkierte Autos. Regeln in domain/traffic, Zeichnen in world/vehicles
import * as T from 'three';
import { game } from '../core/state.js';
import { districts, inCore, tileDistance, tileHeight, tileKey, tilesAround } from '../city/districts.js';
import { R } from '../core/renderer.js';
import { DETAIL } from '../core/quality/levels.js';
import { ROAD_STYLE, SIDEWALK } from '../city/district-build.js';
import { NET_EDGE, RING, gapAt, segs, world as trafficWorld } from './traffic.js';
import { busLines } from './bus-rides.js';
import { CAR_PAINTS, VEHICLES, carBody, paintwork } from './vehicles.js';
import { deckTop } from '../city/decks.js';
import { cityTime } from '../core/loop.js';
import { people } from '../people/people.js';
import { slat } from '../core/parts.js';
import { dice } from '../city/facades.js';
import { onRails } from './railway.js';
import { districtGap as gapOutside, lineGap as distanceToLine } from '../../domain/traffic/district-ground';
import { DistrictTraffic } from '../../domain/traffic/district-traffic';
import { Crowd } from '../../domain/traffic/passers-by';
import { furnishTile } from '../../domain/traffic/street-furniture';
import { createLampGeometry, drawFurniture } from '../../world/vehicles/street-furniture';
import { content } from '../core/loaded-data.js';

export let districtLife, lifeNet;
const districtMap = { tileAt: (key) => districts.tiles.get(key), keyAt: tileKey };
export function districtGap(X, Z) {
  return gapOutside(districtMap, X, Z);
}
export const lineGap = (x1, z1, x2, z2, x, z) => distanceToLine([x1, z1, x2, z2], x, z);

// Strassen, auf denen eine Buslinie fährt: dort dürfen Busse auch durch Quartierstrassen und Begegnungszonen
function busLineCells() {
  let busCells = null;
  return (X, Z) => {
    if (!busCells) {
      busCells = new Set();
      for (let L of busLines)
        for (let i = 1; i < L.x.length; i++) {
          let m = Math.ceil((L.at[i] - L.at[i - 1]) / 3) || 1;
          for (let k = 0; k <= m; k++)
            busCells.add(
              Math.round((L.x[i - 1] + ((L.x[i] - L.x[i - 1]) * k) / m) / 6) +
                ',' +
                Math.round((L.z[i - 1] + ((L.z[i] - L.z[i - 1]) * k) / m) / 6),
            );
        }
    }
    let i = Math.round(X / 6),
      j = Math.round(Z / 6);
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) if (busCells.has(i + a + ',' + (j + b))) return true;
    return false;
  };
}

// Strassen und Wege einer Kachel als Strecken [x1,z1,x2,z2,halbe Breite,Art,Name,Brücke]
function linesOf(t) {
  return (t.lines ||= t.roads.flatMap(([name, kind, bridge, , p]) => {
    let out = [];
    for (let i = 2; i < p.length; i += 2)
      out.push([
        t.cx + p[i - 2] / 100,
        t.cz + p[i - 1] / 100,
        t.cx + p[i] / 100,
        t.cz + p[i + 1] / 100,
        width(kind) / 2,
        kind,
        name,
        bridge,
      ]);
    return out;
  }));
}
const width = (kind) => (ROAD_STYLE[kind.replace('_link', '')] || [3])[0];

export function setup() {
  const rules = content.roadTraffic.districts;
  const NET = 250;
  const coreSegs = [...segs],
    coreRing = [...RING];
  const inNet = (p) => p[0] > NET_EDGE[0] && p[0] < NET_EDGE[1] && p[1] > NET_EDGE[2] && p[1] < NET_EDGE[3];
  // Ab hier gilt die Spielfigur als draussen; am Rand der Altstadt sind beide Netze in Betrieb
  const leaving = () => game.x < -285 || game.x > 165 || game.z < -355 || game.z > 194;
  const types = [VEHICLES.klein, VEHICLES.van, VEHICLES.bus];
  const traffic = new DistrictTraffic({
    net: {
      rules,
      radius: NET,
      types,
      gapAt,
      lineGap: distanceToLine,
      tilesAround,
      tileAt: (key) => districts.tiles.get(key),
      isInOldTownNet: inNet,
      isAtOldTownRim: (X, Z) =>
        X < NET_EDGE[0] + 14 || X > NET_EDGE[1] - 14 || Z < NET_EDGE[2] + 14 || Z > NET_EDGE[3] - 14,
      coreSegs,
      onBusLine: busLineCells(),
      deckHeight: (X, Z) => (deckTop(X, Z) ?? -1e9) - game.ground(X, Z),
      roadWidth: width,
    },
    traffic: trafficWorld,
    coreSegs,
    coreRing,
    isLeaving: leaving,
    isFar: () => game.x < -345 - 170 || game.x > 225 + 170 || game.z < -415 - 170 || game.z > 254 + 170,
    areTilesLoaded: (X, Z, d) => tilesAround(X, Z, d).every((k) => districts.tiles.get(k)?.ground),
    budget: DETAIL.build,
    now: () => performance.now(),
  });

  // ---- Passanten ----
  const paths = new Set(rules.paths),
    cars = new Set([...Object.keys(rules.limits), ...rules.fastRoads]);
  const crowd = new Crowd({
    player: game,
    random: () => Math.random(),
    time: () => cityTime,
    isSeen: trafficWorld.isSeen,
    isInOldTown: inCore,
    gapAt: districtGap,
    tilesNear: (d) =>
      tilesAround(game.x, game.z, d)
        .filter((k) => districts.tiles.get(k)?.ground)
        .map((k) => districts.tiles.get(k)),
    linesOf,
    hasSidewalk: (kind) => SIDEWALK.has(kind),
    isPath: (kind) => paths.has(kind),
    isCarRoad: (kind) => cars.has(kind),
    crowd: DETAIL.crowd,
  });

  // ---- Laternen und parkierte Autos ----
  const parkedType = VEHICLES[content.roadTraffic.parkedCar];
  let parkedGeo = null;
  const look = {
    lamp: createLampGeometry(slat),
    lampMaterial: new T.MeshStandardMaterial({ vertexColors: true }),
    car: () => (parkedGeo ||= carBody(parkedType, 0xf2f2f2)),
    carMaterial: paintwork,
    carType: parkedType,
    paints: CAR_PAINTS,
  };
  const furnishing = {
    half: districts.tile / 2,
    roadWidth: width,
    hasSidewalk: (kind) => SIDEWALK.has(kind),
    isCarRoad: (kind) => cars.has(kind),
    isDrivable: (kind) => kind in rules.limits,
    isInOldTown: inCore,
    isOnRails: (...args) => onRails(...args),
    gapAt: districtGap,
    linesOf,
    cars: DETAIL.cars,
    paints: CAR_PAINTS.length,
  };
  function furnish(t) {
    let life = furnishTile(t, furnishing, dice(t.i * 613 + t.j * 71 + 9000)),
      group = drawFurniture(life, look, (X, Z) => tileHeight(t, X, Z));
    for (let [X, Z] of life.lamps) t.trunks.push([X, Z, 0.14]);
    for (let [, , , three] of life.cars) t.trunks.push(...three);
    t.life = { group, lamps: life.lamps, cars: life.cars.map(([X, Z, A, three]) => [X, Z, A, three]) };
    t.group.add(group);
    districts.near = '';
    R.shadowMap.needsUpdate = true;
  }
  let lightNext = 0;
  function streetLights() {
    let now = performance.now();
    if (now < lightNext) return;
    lightNext = now + 70;
    let best = null,
      min = DETAIL.lights[0];
    for (let t of districts.tiles.values()) {
      if (!t.ground || !t.group) continue;
      let d = tileDistance(t, game.x, game.z);
      if (t.life) t.life.group.visible = d < DETAIL.lights[1];
      else if (d < min) {
        min = d;
        best = t;
      }
    }
    if (best) furnish(best);
  }

  // Jedes Bild: arrived läuft nach einem Sprung ein paar Sekunden, so lange darf alles auch im Bild erscheinen
  let arrived = 0,
    lastX = game.x,
    lastZ = game.z;
  districtLife = (dt) => {
    if (Math.hypot(game.x - lastX, game.z - lastZ) > 45) arrived = 12;
    lastX = game.x;
    lastZ = game.z;
    if (!dt) return;
    streetLights();
    if (traffic.step(arrived)) arrived = 0;
    crowd.step(people, leaving(), arrived);
    arrived = Math.max(0, arrived - dt);
  };
  // Für Prüfskripte: das aktuelle Strassennetz
  lifeNet = () => traffic.net;
}
