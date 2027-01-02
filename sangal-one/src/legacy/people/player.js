// SANGAL ONE · Spielerzustand, Kollision, Minikarte
import { isInsideOutline, obstaclesFrom, tourStopsFrom } from '../../domain/people/player-rules';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { feet, levelSolid, sameLevel } from '../city/decks.js';
import { inCore, outside } from '../city/districts.js';
import { hypot } from '../core/renderer.js';
import { footprint } from '../city/terrain.js';
import { collisions } from '../city/trees.js';
import { vehicleHit } from '../traffic/vehicles.js';
import { drawCityMap, mapPieces } from '../ui/citymap.js';
import { rentalScooters } from '../traffic/scooters.js';

// Filled in setup() from the content of the year; other scripts keep these arrays
export const targets = [];
export const MONUMENTS = [];
export function inside(x, z, p) {
  return isInsideOutline(x, z, p);
}
// Höhe der Füsse: auf Brücken und in Unterführungen anders als der Boden (decks.js)
export function standY() {
  return feet();
}
export function hit(X, Z) {
  return outside(X, Z) || solid(X, Z);
}
export function solid(X, Z) {
  let l = levelSolid(X, Z);
  if (l !== null) return l;
  return (
    MONUMENTS.some(([u, v, k]) => hypot(X - u, Z - v) < k) ||
    (inCore(X, Z) ? footprint(X, Z) : game.districtSolid(X, Z))
  );
}
export function blocked(X, Z) {
  let r = game.drive ? 0.9 : 0.27;
  if (
    collisions.some(
      ([u, v, k]) =>
        hypot(u - X, v - Z) < k + r && hypot(u - X, v - Z) < hypot(u - game.x, v - game.z) && sameLevel(u, v),
    ) ||
    (!game.drive && vehicleHit(X, Z, r))
  )
    return true;
  for (let i of [-1, 1]) for (let j of [-1, 1]) if (hit(X + r * i, Z + r * j)) return true;
  return hit(X, Z);
}
export function drawMap(c, large) {
  if (large) return drawCityMap(c);
  let g = c.getContext('2d');
  g.fillStyle = '#293940';
  g.fillRect(0, 0, c.width, c.height);
  g.save();
  g.translate(79 - game.x * 1.1, 79 - game.z * 1.1);
  g.scale(1.1, 1.1);
  mapPieces(g, game.x - 80, game.x + 80, game.z - 80, game.z + 80, 1);
  function dot(X, Z, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(X, Z, 6, 0, 7);
    g.fill();
  }
  if (!game.exploring && game.idx < targets.length) {
    let [X, Z] = targets[game.idx],
      s = Math.min(1, 62 / hypot(X - game.x, Z - game.z));
    dot(game.x + (X - game.x) * s, game.z + (Z - game.z) * s, '#cafa76');
  }
  rentalScooters.drawOnMap(g);
  if (!game.drive) dot(game.cx, game.cz, '#6bd8ff');
  g.translate(game.x, game.z);
  g.rotate(game.a);
  g.fillStyle = 'white';
  g.beginPath();
  g.moveTo(0, -10);
  g.lineTo(7, 8);
  g.lineTo(0, 5);
  g.lineTo(-7, 8);
  g.fill();
  g.restore();
}
export function setup() {
  targets.push(...tourStopsFrom(content.people.tourStops));
  MONUMENTS.push(...obstaclesFrom(content.people.monuments));
  game.x = -151;
  game.z = -153;
  game.a = 1.06;
  game.pitch = 0.065;
  game.drive = false;
  game.v = 0;
  game.keys = {};
  game.cx = -155;
  game.cz = -154;
  game.ca = 1.45;
  game.idx = 5;
  game.sx = 999;
  game.sz = 999;
}
