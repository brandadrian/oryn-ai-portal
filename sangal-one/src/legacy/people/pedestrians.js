// SANGAL ONE · Passanten: laufen ihre Wege ab und weichen der Spielfigur aus
import { game } from '../core/state.js';
import { people } from './people.js';
import { C, PI, atan2, cos, hypot, sin } from '../core/renderer.js';
import { evade } from './reactions.js';
import { footprint } from '../city/terrain.js';
import { collisions } from '../city/trees.js';
import { stagger } from './characters.js';

export function walk(now) {
  let dt = Math.min(0.1, Math.max(0, (now - game.walkLast) / 1000));
  game.walkLast = now;
  for (let p of people) {
    let { group, limbs, X, Z, U, V, L, offset, speed } = p;
    if (p.turn) {
      p.turn = false;
      let q = (0.001 * speed) / L,
        t = ((now - p.lag) * q + offset * 2) % 2;
      p.lag -= (2 - 2 * t) / q;
    }
    let t = (((((now - (p.lag || 0)) * 0.001 * speed) / L + offset * 2) % 2) + 2) % 2,
      m = t > 1 ? 2 - t : t,
      px = X + (U - X) * m,
      pz = Z + (V - Z) * m,
      step = t * L * 4.8;
    let D = hypot(px - game.x, pz - game.z);
    // Fahrzeugen und der Spielfigur ausweichen
    if (D < 55) {
      let w = t > 1 ? -1 : 1;
      evade(p, px, pz, (w * (U - X)) / L, (w * (V - Z)) / L, dt);
      px += p.ox;
      pz += p.oz;
      D = hypot(px - game.x, pz - game.z);
    }
    if (!game.drive && D < 1.1) {
      px = game.x + ((px - game.x) * 1.1) / (D || 0.01);
      pz = game.z + ((pz - game.z) * 1.1) / (D || 0.01);
      D = 1.1;
    }
    group.visible =
      D < 55 &&
      !p.inside &&
      !footprint(px, pz) &&
      !collisions.some(([u, v, k]) => Math.abs(u - px) < k && Math.abs(v - pz) < k) &&
      hypot(px - C.position.x, pz - C.position.z) > 0.9;
    if (!group.visible) continue;
    for (let c of group.children) if (c.userData.detail) c.visible = D < 16;
    group.position.set(px, game.ground(px, pz) + 0.026 * Math.abs(cos(step)) + (p.hop || 0), pz);
    group.rotation.set(0, p.scare > 0.2 ? p.face : atan2(U - X, V - Z) + (t > 1 ? PI : 0), 0);
    if (p.out) {
      stagger(p);
      step = p.stride || 0;
    }
    let swing = p.waits ? 0.12 : 1,
      up = p.scare > 0.5 ? -2.5 : 0;
    for (let { hip, knee, arm, s } of limbs) {
      hip.rotation.x = 0.42 * swing * s * sin(step) - 0.09;
      knee.rotation.x = 0.51 * swing * Math.max(0, s * cos(step));
      arm.rotation.x = -0.34 * swing * s * sin(step) - 0.12 + up;
    }
  }
}
export function setup() {}
