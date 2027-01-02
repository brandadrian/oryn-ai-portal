// SANGAL ONE · Passanten reagieren: Platz machen, stehen bleiben, auf die Hupe hüpfen, Sprüche auf St. Galler Art
import * as T from 'three';
import { game } from '../core/state.js';
import { fleet, rectDistance } from '../traffic/vehicles.js';
import { C, atan2, cos, hypot, sin } from '../core/renderer.js';
import { gapAt } from '../traffic/traffic.js';
import { people } from './people.js';
import { sfxHorn } from '../audio/sound.js';
import { archive } from '../ui/guide.js';

export let bubbles, bubbleAt;
export const DIALECT = [
  'Hoi, pass doch uuf!',
  'Jo jo, i gang jo scho!',
  'Sapperlott, isch da luut!',
  'Häsch es pressant?',
  'Nöd so jufle, gäll!',
  'Do isch doch ka Autobahn!',
  'Hopp Sanggalle!',
  'Spinnsch eigentlich?',
  'Uiuiui, mini Ohre!',
  'Hüt scho e Bratwurscht gha?',
  'Bisch im Seich dihei?',
  'Gmüetli, gmüetli!',
  'Jesses Gott!',
  'Also nei, so öppis!',
];
export const hornOn = 0;
// Ausweichen: Versatz p.ox,p.oz zum gewohnten Weg; wx,wz ist die Gehrichtung
export function evade(p, px, pz, wx, wz, dt) {
  if (p.ox === undefined)
    Object.assign(p, { ox: 0, oz: 0, lag: 0, still: 0, scare: 0, hop: 0, vy: 0, face: 0, waits: false });
  p.scare = Math.max(0, p.scare - dt);
  if (p.hop || p.vy) {
    p.hop += p.vy * dt;
    p.vy -= 11 * dt;
    if (p.hop <= 0) p.hop = p.vy = 0;
  }
  let held = false,
    wait = false,
    X = px + p.ox,
    Z = pz + p.oz;
  for (let ve of fleet) {
    let dx = X - ve.x,
      dz = Z - ve.z;
    if (dx * dx + dz * dz > 1100) continue;
    let t = ve.type,
      s = sin(ve.a),
      c = cos(ve.a),
      f = dx * s - dz * c,
      q = dx * c + dz * s,
      sp = ve.v;
    if (sp < 0) {
      sp = -sp;
      f = -f;
    }
    let moving = sp > 0.5,
      fear = p.scare > 0 ? 0.8 : 0,
      ahead = moving ? 1.2 + sp * 1.5 : 1.5;
    if (f < -t.hl - 0.4 || f > t.hl + ahead) continue;
    let need = t.hw + (moving ? 0.8 : 0.42) + fear,
      w = Math.abs(q),
      side = q < 0 ? -1 : 1;
    if (w < need + 0.45) held = true;
    if (w >= t.hw && w < need + 0.5 && -(wx * c + wz * s) * side > 0.3) wait = true;
    if (w >= need) continue;
    // Zur freien Seite, notfalls vor dem Wagen hinüber
    let m = need - w;
    if (
      gapAt(X + c * side * m, Z + s * side * m) < 0.3 &&
      gapAt(X - c * side * (need + w), Z - s * side * (need + w)) > 0.3
    ) {
      side = -side;
      m = need + w;
    }
    let rate = Math.min(6.5, Math.max(1.5, moving ? m / Math.max(0.15, ((f - t.hl) / sp) * 0.6) : 1.6)),
      step = Math.min(m, rate * dt);
    X += c * side * step;
    Z += s * side * step;
    if (rate > 3.6 && !p.hop && p.scare <= 0 && moving) {
      p.vy = 2.6;
      p.scare = 1;
      p.face = atan2(ve.x - X, ve.z - Z);
      if (Math.random() < 0.16) speak(p);
    }
  }
  p.ox = X - px;
  p.oz = Z - pz;
  p.inside = fleet.some(
    (ve) => Math.abs(ve.x - X) < 7 && Math.abs(ve.z - Z) < 7 && rectDistance(ve, X, Z) < -0.02,
  );
  if (wait) {
    p.still += dt;
    p.lag += dt * 1000;
    if (p.still > 5) {
      p.still = 0;
      p.turn = true;
    }
  } else p.still = Math.max(0, p.still - dt);
  p.waits = wait;
  if (!held) {
    let l = hypot(p.ox, p.oz);
    if (l) {
      let k = Math.max(0, 1 - (dt * 1.3) / l),
        X = px + p.ox * k,
        Z = pz + p.oz * k;
      if (l < 0.02) k = 0;
      if (
        !fleet.some((ve) => Math.abs(ve.x - X) < 8 && Math.abs(ve.z - Z) < 8 && rectDistance(ve, X, Z) < 0.4)
      ) {
        p.ox *= k;
        p.oz *= k;
      }
    }
  }
}
// Letzte Sicherung: steht jemand dort, wo das Fahrzeug hin will, springt er zur Seite; geht das nicht, hält das Fahrzeug
export function clearPeople(ve, X, Z, A) {
  let { hl, hw } = ve.type,
    s = sin(A),
    c = cos(A);
  for (let p of people) {
    if (!p.group.visible) continue;
    let g = p.group.position,
      dx = g.x - X,
      dz = g.z - Z,
      f = dx * s - dz * c,
      q = dx * c + dz * s;
    if (Math.abs(f) > hl + 0.3 || Math.abs(q) > hw + 0.3) continue;
    let done = false;
    for (let e of q < 0 ? [-1, 1] : [1, -1]) {
      let m = e * (hw + 0.36) - q,
        u = g.x + c * m,
        w = g.z + s * m;
      if (
        Math.abs(m) < hw + 0.9 &&
        gapAt(u, w) > 0.25 &&
        !fleet.some((o) => o !== ve && rectDistance(o, u, w) < 0.3)
      ) {
        p.ox = (p.ox || 0) + u - g.x;
        p.oz = (p.oz || 0) + w - g.z;
        g.x = u;
        g.z = w;
        if (Math.abs(ve.v) > 1) {
          p.vy = 2.8;
          p.scare = 1;
          p.face = atan2(X - u, Z - w);
        }
        done = true;
        break;
      }
    }
    if (!done && Math.abs(f) < hl + 0.15 && Math.abs(q) < hw + 0.15) {
      let now = rectDistance(ve, g.x, g.z);
      if (now > 0 || now < rectDistance({ x: X, z: Z, a: A, type: ve.type }, g.x, g.z)) continue;
      return false;
    }
    if (!done) return false;
  }
  return true;
}
export const LOCAL_LINES = [
  [
    -560,
    150,
    260,
    [
      'Sapperlott, scho wieder Verspötig!',
      'Wart, min Zug fahrt!',
      'Isch das de Zug uf Züri?',
      'I wart do scho e Wiili.',
      'Nöd so jufle, de Bus wartet scho!',
      'Häsch du es Billett?',
    ],
  ],
  [
    -5035,
    1799,
    420,
    [
      'Hopp Sanggalle!',
      'Hüt gwünned mer, gäll!',
      'Sapperlott, was en Schuss!',
      'Grüen-wiss, e Läbe lang!',
      'Chunsch au a de Match?',
      'Zerscht e Bratwurscht, denn de Match.',
    ],
  ],
  [
    850,
    340,
    420,
    [
      'Isch s Wasser scho warm?',
      'Hüt isch perfekt zum Bade!',
      'Sapperlott, isch da chalt!',
      'Nomol eini, denn gömmer hei.',
      'Nöd uf mis Badtuech stoh!',
      'Do obe hät me di schönscht Ussicht.',
    ],
  ],
  [
    500,
    900,
    380,
    [
      'Hoi, wie gohts im Dorf?',
      'Do kennt mer sich no!',
      'Mit em Bähnli isch mer schnell dunne.',
      'Schö ruhig do obe, gäll?',
      'Gosch au no uf Drei Weiere?',
    ],
  ],
  [
    -130,
    -860,
    330,
    [
      'I sött no lerne …',
      'Häsch d Prüefig au scho gha?',
      'I bruuch zerscht en Kafi.',
      'Nöd so jufle, d Vorlesig fangt erst aa!',
      'Vo do gseht mer di ganz Stadt.',
    ],
  ],
];
export function dialectLine() {
  let l = LOCAL_LINES.find(([X, Z, r]) => hypot(X - game.x, Z - game.z) < r);
  l = l && Math.random() < 0.6 ? l[3] : DIALECT;
  return l[Math.floor(Math.random() * l.length)];
}
export function speak(p, text = dialectLine()) {
  let now = performance.now(),
    b = bubbles.find((b) => !b.p);
  if (!b || bubbles.some((b) => b.p === p || (b.d.textContent === text && b.p))) return;
  b.p = p;
  b.end = now + 2600;
  b.d.textContent = text;
}
export function placeBubbles() {
  for (let b of bubbles) {
    if (!b.p) continue;
    let g = b.p.group;
    if (performance.now() > b.end || !g.visible || !document.getElementById('big').hidden) {
      b.p = null;
      b.d.hidden = true;
      continue;
    }
    bubbleAt.set(g.position.x, g.position.y + 2.15, g.position.z).project(C);
    let on = bubbleAt.z < 1 && Math.abs(bubbleAt.x) < 0.95 && Math.abs(bubbleAt.y) < 1;
    b.d.hidden = !on;
    if (on)
      b.d.style.transform = `translate(-50%,-100%) translate(${(((bubbleAt.x + 1) * innerWidth) / 2) | 0}px,${(((1 - bubbleAt.y) * innerHeight) / 2) | 0}px)`;
  }
}
// Hupe: wer vorne oder nah steht, springt weg und schaut her
export function honk(ve) {
  if (typeof sfxHorn === 'function') sfxHorn(ve);
  let s = sin(ve.a),
    c = cos(ve.a),
    talk = null,
    min = 99;
  for (let p of people) {
    if (!p.group.visible || p.ox === undefined) continue;
    let g = p.group.position,
      dx = g.x - ve.x,
      dz = g.z - ve.z,
      l = hypot(dx, dz),
      f = dx * s - dz * c,
      q = Math.abs(dx * c + dz * s);
    if (!((f > 0 && f < ve.type.hl + 15 && q < ve.type.hw + 3.2) || l < ve.type.hl + 4)) continue;
    if (!p.hop) p.vy = 2.3 + Math.random();
    p.scare = 1.5;
    p.face = atan2(-dx, -dz);
    if (l < min) {
      min = l;
      talk = p;
    }
  }
  if (talk && Math.random() < 0.5) speak(talk);
}
export function setup() {
  game.walkLast = 0;
  bubbles = [0, 1].map(() => {
    let d = document.createElement('div');
    d.className = 'bubble';
    d.hidden = true;
    document.body.append(d);
    return { d, p: null, end: 0 };
  });
  bubbleAt = new T.Vector3();
  addEventListener('keydown', (e) => {
    if (
      e.code == 'KeyH' &&
      !e.repeat &&
      game.drive &&
      game.ride &&
      !archive.open &&
      document.getElementById('big').hidden
    )
      honk(game.ride);
  });
}
