// SANGAL ONE · Sprung an einen Ort per Klick oder Tippen auf die grosse Karte
import { game } from '../core/state.js';
import { blocks } from '../core/parts.js';
import { collisions } from '../city/trees.js';
import { MONUMENTS, hit, solid, targets } from '../people/player.js';
import { footprint } from '../city/terrain.js';
import { nearestOutside, travelFar } from './citymap.js';
import { levelReset } from '../city/decks.js';
import { PI, cos, sin } from '../core/renderer.js';
import { freeDistance } from './camera.js';
import { archive } from './guide.js';

export let reachable;
export const CELL = 0.5;
export const WEST = -283;
export const NORTH = -354;
export const COLS = 882;
export const ROWS = 1090;
// Raster aller Stellen, die man zu Fuss erreicht (geschlossene Innenhöfe zählen nicht)
export function findReachable() {
  let c = document.createElement('canvas');
  c.width = COLS;
  c.height = ROWS;
  let g = c.getContext('2d', { willReadFrequently: true });
  g.scale(1 / CELL, 1 / CELL);
  g.translate(-WEST, -NORTH);
  g.lineWidth = 0.9;
  g.lineJoin = 'round';
  for (let p of blocks) {
    g.beginPath();
    for (let q of p) g.lineTo(q[0], q[1]);
    g.closePath();
    g.fill();
    g.stroke();
  }
  for (let [u, v, k] of [...collisions, ...MONUMENTS]) {
    g.beginPath();
    g.arc(u, v, k + 0.3, 0, 7);
    g.fill();
  }
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      let X = i * CELL + WEST,
        Z = j * CELL + NORTH;
      if ([-0.35, 0.35].some((r) => footprint(X + r, Z - 0.35) || footprint(X + r, Z + 0.35)))
        g.fillRect(X - 0.05, Z - 0.05, 0.1, 0.1);
    }
  let px = g.getImageData(0, 0, COLS, ROWS).data,
    seen = new Uint8Array(COLS * ROWS),
    queue = [];
  let add = (i, j) => {
    let n = j * COLS + i;
    if (i > 0 && j > 0 && i < COLS - 1 && j < ROWS - 1 && !seen[n] && !px[n * 4 + 3]) {
      seen[n] = 1;
      queue.push(n);
    }
  };
  for (let [X, Z] of targets) add(Math.round((X - WEST) / CELL), Math.round((Z - NORTH) / CELL));
  while (queue.length) {
    let n = queue.pop(),
      i = n % COLS,
      j = (n - i) / COLS;
    add(i + 1, j);
    add(i - 1, j);
    add(i, j + 1);
    add(i, j - 1);
  }
  return seen;
}
export function nearestWalkable(X, Z) {
  if (!(X > -283 && X < 158 && Z > -354 && Z < 191))
    return (
      nearestOutside(X, Z) ||
      nearestWalkable(Math.max(-280, Math.min(155, X)), Math.max(-350, Math.min(188, Z)))
    );
  reachable ||= findReachable();
  let I = (X - WEST) / CELL,
    J = (Z - NORTH) / CELL;
  for (;;) {
    let best = 0,
      min = Infinity;
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++)
        if (reachable[j * COLS + i]) {
          let l = (i - I) ** 2 + (j - J) ** 2;
          if (l < min) {
            min = l;
            best = j * COLS + i;
          }
        }
    let u = (best % COLS) * CELL + WEST,
      v = Math.floor(best / COLS) * CELL + NORTH;
    if ([-0.3, 0.3].every((r) => !hit(u + r, v - 0.3) && !hit(u + r, v + 0.3))) return [u, v];
    reachable[best] = 0;
  }
}
export function jumpTo(X, Z, then) {
  if (!(X > -283 && X < 158 && Z > -354 && Z < 191)) {
    travelFar(X, Z, then);
    return;
  }
  [game.x, game.z] = nearestWalkable(X, Z);
  land();
  then?.();
}
export function land() {
  levelReset();
  game.drive = false;
  game.v = 0;
  game.keys = {};
  document.getElementById('big').hidden = true;
  game.lastUI = -999;
  game.pitch = 0.065;
  game.sx = 999;
  // Nicht vor einer Wand landen: sonst dorthin schauen, wo vorne und hinten am meisten Platz ist
  let room = (yaw) => {
    let d = 0;
    while (d < 16 && !solid(game.x + sin(yaw) * d, game.z - cos(yaw) * d)) d += 0.5;
    return d + 5 * freeDistance(yaw, 3.8);
  };
  if (room(game.a) < 27) {
    let from = game.a,
      best = room(game.a);
    for (let i = 1; i < 16; i++) {
      let yaw = from + (i * PI) / 8,
        r = room(yaw);
      if (r > best) {
        best = r;
        game.a = yaw;
      }
    }
  }
}
export function setup() {
  reachable = null;
  // Die Minikarte öffnet die grosse Karte
  document.getElementById('map').onclick = () => {
    if (!archive.open) {
      document.getElementById('big').hidden = false;
      game.keys = {};
      game.lastUI = -999;
    }
  };
}
