// SANGAL ONE · Verkehr: Adapter zu domain/traffic. Strassennetz der Altstadt, Fahrzeuge im Verkehr
// Regeln in domain/traffic, Inhalt in content/2027/road-traffic.json
import { parts } from '../parts';
import { game } from '../core/state';
import { content, data } from '../core/loaded-data';
import { fillGaps, gapIn } from '../../../domain/traffic/gap-field';
import { isCarStreet, buildOldTownNet } from '../../../domain/traffic/old-town-net';
import { pointOnPath } from '../../../domain/traffic/segment';
import { isCarSeen, isSeen } from '../../../domain/traffic/sight';
import * as path from '../../../domain/traffic/path';
import { driveTraffic as drive } from '../../../domain/traffic/drive-traffic';
import { trafficStep as step } from '../../../domain/traffic/traffic-step';

// Direkt weitergereicht, damit es sie schon gibt, wenn andere Dateien sie beim Laden brauchen
export { createSegment as makeSeg, resample, smoothPath } from '../../../domain/traffic/segment';
export { releaseTraffic, sideways } from '../../../domain/traffic/path';
export { AHEAD } from '../../../domain/traffic/traffic-world';
export let px_, pz_, TRAFFIC_MIX, lastSpot, trafficMade, scanHit;
export const GAP = { x: -345, z: -415, s: 0.5, w: 1140, h: 1340, d: null };
export function gapAt(X, Z) {
  return gapIn(GAP, X, Z, (x, z) =>
    typeof parts.districtLife.districtGap == 'function' ? parts.districtLife.districtGap(x, z) : 0,
  );
}
export let ONE_WAY, NO_TRAFFIC, NET_EDGE;
export function carStreet(id, p, h) {
  return isCarStreet(content.roadTraffic.oldTown, id, p, h);
}
export const segs = [];
export const crossings = [];
export function onPath(p, d, from = 0) {
  ({ x: px_, z: pz_ } = pointOnPath(p, d, from));
}
export const RING = [28, 150];
export const trafficOn = true;
const eye = () => ({
  x: parts.renderer.C.position.x,
  z: parts.renderer.C.position.z,
  yaw: -parts.renderer.C.rotation.y,
  fov: parts.renderer.C.fov,
  aspect: parts.renderer.C.aspect,
});
export function seen(X, Z, r = 4) {
  return isSeen(eye(), parts.player.solid, X, Z, r);
}
export function seenCar(X, Z, A, hl) {
  return isCarSeen(seen, X, Z, A, hl);
}
export const nearPeople = [];

// Was der Verkehr vom laufenden Spiel braucht
export const world = {
  player: game,
  ownCar: () => parts.vehicles.ownCar,
  // vehicles.js und traffic.js laden einander, darum erst beim Fahren nachschlagen
  get fleet() {
    return parts.vehicles.fleet;
  },
  segs,
  ring: RING,
  random: () => Math.random(),
  gapAt,
  isSeen: seen,
  nearPeople: () => nearPeople,
  clearPeople: (...place) => parts.reactions.clearPeople(...place),
  honk: (...sound) => parts.reactions.honk(...sound),
  // Bahn und Bus richten sich erst später ein, darum auch hier erst beim Fahren nachschlagen
  railAhead: (...args) => parts.railway.railAhead(...args),
  boardLine: (...args) => parts.busRides.boardLine(...args),
  followLine: (...args) => parts.busRides.followLine(...args),
  busStops: (...args) => parts.busRides.busStops(...args),
};
export function enterTraffic(ve, open) {
  return path.enterTraffic(ve, open, world);
}
export function extendPath(ve) {
  path.extendPath(ve, world);
}
export function mayCross(ve, s) {
  return path.mayCross(ve, s, parts.vehicles.fleet);
}
export function driveTraffic(ve, dt) {
  drive(ve, dt, world);
}
export function trafficStep(dt) {
  if (!trafficOn || !dt) return;
  if (trafficMade < TRAFFIC_MIX.length && segs.length)
    for (; trafficMade < TRAFFIC_MIX.length; trafficMade++) {
      let ve = parts.vehicles.addVehicle(
        TRAFFIC_MIX[trafficMade],
        trafficMade,
        -500 - trafficMade * 20,
        -500,
        0,
      );
      enterTraffic(ve, true);
    }
  nearPeople.length = 0;
  for (let p of parts.people.people) if (p.group.visible) nearPeople.push(p);
  step(dt, world, { lastSpot });
}
// Raster mit dem Abstand zum nächsten Hindernis (Häuser, Bäume, Stände, Laternen)
function paintObstacles() {
  let { w, h, s } = GAP,
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  let g = c.getContext('2d', { willReadFrequently: true });
  g.scale(1 / s, 1 / s);
  g.translate(-GAP.x, -GAP.z);
  for (let p of parts.shapes.blocks) {
    g.beginPath();
    for (let q of p) g.lineTo(q[0], q[1]);
    g.closePath();
    g.fill();
  }
  for (let [u, v, k] of [...parts.trees.collisions, ...parts.player.MONUMENTS]) {
    g.beginPath();
    g.arc(u, v, Math.max(k, 0.3), 0, 7);
    g.fill();
  }
  return g.getImageData(0, 0, w, h).data;
}
export function setup() {
  const rules = content.roadTraffic;
  ({ oneWay: ONE_WAY, noTraffic: NO_TRAFFIC, edge: NET_EDGE } = rules.oldTown);
  ONE_WAY = new Set(ONE_WAY);
  NO_TRAFFIC = new Set(NO_TRAFFIC);
  const px = paintObstacles();
  GAP.d = fillGaps(
    GAP,
    (n, X, Z) =>
      px[n * 4 + 3] > 60 ||
      parts.terrain.footprint(X, Z) ||
      parts.terrain.footprint(X + 0.25, Z) ||
      parts.terrain.footprint(X, Z + 0.25) ||
      parts.terrain.footprint(X + 0.25, Z + 0.25),
  );
  px_ = 0;
  pz_ = 0;
  segs.length = 0;
  crossings.length = 0;
  buildOldTownNet(
    data,
    rules.oldTown,
    gapAt,
    [parts.vehicles.VEHICLES.klein, parts.vehicles.VEHICLES.van, parts.vehicles.VEHICLES.bus],
    {
      segs,
      crossings,
    },
  );
  TRAFFIC_MIX = parts.levels.DETAIL.big ? rules.mix.big : rules.mix.small;
  lastSpot = [game.x, game.z];
  trafficMade = 0;
  scanHit = null;
}
