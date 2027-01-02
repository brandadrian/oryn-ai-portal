// SANGAL ONE · Leben in den Quartieren: Adapter zu domain/traffic. Verkehr und Passanten folgen der Spielfigur
// aus der Altstadt hinaus, dazu Laternen und parkierte Autos. Regeln in domain/traffic, Zeichnen in world/vehicles
import { createCarBody as carBody } from '../../../world/vehicles/car-body';
import { parts } from '../parts';
import * as T from 'three';
import { game } from '../core/state';
import {
  districtGap as gapOutside,
  lineGap as distanceToLine,
} from '../../../domain/traffic/district-ground';
import { DistrictTraffic } from '../../../domain/traffic/district-traffic';
import { Crowd } from '../../../domain/traffic/passers-by';
import { furnishTile } from '../../../domain/traffic/street-furniture';
import { createLampGeometry, drawFurniture } from '../../../world/vehicles/street-furniture';
import { content } from '../core/loaded-data';

export let districtLife, lifeNet;
const districtMap = {
  tileAt: (key) => parts.districts.districts.tiles.get(key),
  keyAt: (...place) => parts.districts.tileKey(...place),
};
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
      for (let L of parts.busRides.busLines)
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
const width = (kind) => (parts.districtBuild.ROAD_STYLE[kind.replace('_link', '')] || [3])[0];

export function setup() {
  const rules = content.roadTraffic.districts;
  const NET = 250;
  const coreSegs = [...parts.traffic.segs],
    coreRing = [...parts.traffic.RING];
  const inNet = (p) =>
    p[0] > parts.traffic.NET_EDGE[0] &&
    p[0] < parts.traffic.NET_EDGE[1] &&
    p[1] > parts.traffic.NET_EDGE[2] &&
    p[1] < parts.traffic.NET_EDGE[3];
  // Ab hier gilt die Spielfigur als draussen; am Rand der Altstadt sind beide Netze in Betrieb
  const leaving = () => game.x < -285 || game.x > 165 || game.z < -355 || game.z > 194;
  const types = [parts.vehicles.VEHICLES.klein, parts.vehicles.VEHICLES.van, parts.vehicles.VEHICLES.bus];
  const traffic = new DistrictTraffic({
    net: {
      rules,
      radius: NET,
      types,
      gapAt: parts.traffic.gapAt,
      lineGap: distanceToLine,
      tilesAround: parts.districts.tilesAround,
      tileAt: (key) => parts.districts.districts.tiles.get(key),
      isInOldTownNet: inNet,
      isAtOldTownRim: (X, Z) =>
        X < parts.traffic.NET_EDGE[0] + 14 ||
        X > parts.traffic.NET_EDGE[1] - 14 ||
        Z < parts.traffic.NET_EDGE[2] + 14 ||
        Z > parts.traffic.NET_EDGE[3] - 14,
      coreSegs,
      onBusLine: busLineCells(),
      deckHeight: (X, Z) => (parts.decks.deckTop(X, Z) ?? -1e9) - game.ground(X, Z),
      roadWidth: width,
    },
    traffic: parts.traffic.world,
    coreSegs,
    coreRing,
    isLeaving: leaving,
    isFar: () => game.x < -345 - 170 || game.x > 225 + 170 || game.z < -415 - 170 || game.z > 254 + 170,
    areTilesLoaded: (X, Z, d) =>
      parts.districts.tilesAround(X, Z, d).every((k) => parts.districts.districts.tiles.get(k)?.ground),
    budget: parts.levels.DETAIL.build,
    now: () => performance.now(),
  });

  // ---- Passanten ----
  const paths = new Set(rules.paths),
    cars = new Set([...Object.keys(rules.limits), ...rules.fastRoads]);
  const crowd = new Crowd({
    player: game,
    random: () => Math.random(),
    time: () => parts.loop.cityTime,
    isSeen: parts.traffic.world.isSeen,
    isInOldTown: parts.districts.inCore,
    gapAt: districtGap,
    tilesNear: (d) =>
      parts.districts
        .tilesAround(game.x, game.z, d)
        .filter((k) => parts.districts.districts.tiles.get(k)?.ground)
        .map((k) => parts.districts.districts.tiles.get(k)),
    linesOf,
    hasSidewalk: (kind) => parts.districtBuild.SIDEWALK.has(kind),
    isPath: (kind) => paths.has(kind),
    isCarRoad: (kind) => cars.has(kind),
    crowd: parts.levels.DETAIL.crowd,
  });

  // ---- Laternen und parkierte Autos ----
  const parkedType = parts.vehicles.VEHICLES[content.roadTraffic.parkedCar];
  let parkedGeo = null;
  const look = {
    lamp: createLampGeometry(parts.shapes.slat),
    lampMaterial: new T.MeshStandardMaterial({ vertexColors: true }),
    car: () => (parkedGeo ||= carBody(parkedType, 0xf2f2f2)),
    carMaterial: parts.vehicles.paintwork,
    carType: parkedType,
    paints: parts.vehicles.CAR_PAINTS,
  };
  const furnishing = {
    half: parts.districts.districts.tile / 2,
    roadWidth: width,
    hasSidewalk: (kind) => parts.districtBuild.SIDEWALK.has(kind),
    isCarRoad: (kind) => cars.has(kind),
    isDrivable: (kind) => kind in rules.limits,
    isInOldTown: parts.districts.inCore,
    isOnRails: (...args) => parts.railway.onRails(...args),
    gapAt: districtGap,
    linesOf,
    cars: parts.levels.DETAIL.cars,
    paints: parts.vehicles.CAR_PAINTS.length,
  };
  function furnish(t) {
    let life = furnishTile(t, furnishing, parts.facades.dice(t.i * 613 + t.j * 71 + 9000)),
      group = drawFurniture(life, look, (X, Z) => parts.districts.tileHeight(t, X, Z));
    for (let [X, Z] of life.lamps) t.trunks.push([X, Z, 0.14]);
    for (let [, , , three] of life.cars) t.trunks.push(...three);
    t.life = { group, lamps: life.lamps, cars: life.cars.map(([X, Z, A, three]) => [X, Z, A, three]) };
    t.group.add(group);
    parts.districts.districts.near = '';
    parts.renderer.R.shadowMap.needsUpdate = true;
  }
  let lightNext = 0;
  function streetLights() {
    let now = performance.now();
    if (now < lightNext) return;
    lightNext = now + 70;
    let best = null,
      min = parts.levels.DETAIL.lights[0];
    for (let t of parts.districts.districts.tiles.values()) {
      if (!t.ground || !t.group) continue;
      let d = parts.districts.tileDistance(t, game.x, game.z);
      if (t.life) t.life.group.visible = d < parts.levels.DETAIL.lights[1];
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
    crowd.step(parts.people.people, leaving(), arrived);
    arrived = Math.max(0, arrived - dt);
  };
  // Für Prüfskripte: das aktuelle Strassennetz
  lifeNet = () => traffic.net;
}
