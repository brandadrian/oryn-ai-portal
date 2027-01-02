// SANGAL ONE · Flächen über und unter dem Boden: Brücken (deck-data.js) und Unterführungen. Aufbau: docs/districts.md
// Die Unterführungen selbst stehen in content/2027/underpasses.json und world/places/underpass/
// Welche Höhe gilt, hängt davon ab, wo man schon steht: levelY ist die Höhe der Füsse oder Räder, levelOn die Brücke oder Unterführung darunter (sonst null)
import * as T from 'three';
import { game } from '../core/state.js';
import { PI, cos, hypot, mat, mesh, rand, sin, tex } from '../core/renderer.js';
import { coreParts, coreShown, districts, tileDistance, tileKey } from './districts.js';
import { solid } from '../people/player.js';
import { ROAD_STYLE, landmark, withGrit } from './district-build.js';
import { DECK_DATA, DECK_KINDS } from './deck-data.js';
import { DETAIL } from '../core/quality/levels.js';
import { content } from '../core/loaded-data.js';
import { LevelMap, STEP_UP_M, createStrip, heightOn, isInBox, isInHole } from '../../domain/levels/level-map';
import { addToLevels, createLayout } from '../../domain/underpass/layout';
import { LineFrame } from '../../shared/geometry';
import { createMaterials } from '../../world/places/underpass/materials';
import { createUnderpass } from '../../world/places/underpass/underpass';

export let levelY, levelOn, levelHit, levelDeep, levelX, levelZ;
export const DECKS = [];
const levels = new LevelMap();

// Names and parameters for the other former scripts, the rules are in domain/levels/level-map.ts
export const stripHeight = heightOn;
export const inRect = isInBox;
export const inHole = isInHole;
export const levelAt = (X, Z) => levels.cellAt(X, Z);
export function addStrip(x, z, u, w, startHeight, endHeight, halfWidth, { pre = 0, post = 0, ...rest }) {
  levels.addStrip(
    createStrip({
      from: { x, z },
      to: { x: u, z: w },
      startHeight,
      endHeight,
      halfWidth,
      before: pre,
      after: post,
      ...rest,
    }),
  );
}
export function levelPick(X, Z, H, up = STEP_UP_M) {
  const { height, floor } = levels.findSurface({ x: X, z: Z }, H, game.ground(X, Z), up);
  levelHit = floor;
  return height;
}
// Pier of a bridge: p is its place on the line of the bridge, across the distance of its middle from there
function addPost(p, size, reach, across = 0) {
  const frame = new LineFrame(p, p.ux, p.uz);
  levels.addPost({ frame: frame.shifted(0, across), ...size }, p, reach);
}
// Hindernis auf der eigenen Höhe? true oder false entscheidet, null überlässt es den Häusern
export function levelSolid(X, Z) {
  let c = levelAt(X, Z);
  if (!c) return levelOn?.under ? true : null;
  let g = game.ground(X, Z),
    H = levelY ?? g,
    y = levelPick(X, Z, H),
    s = levelHit;
  if (y === null || (game.drive && s?.under)) return true;
  if (
    (s?.under && H - y > 0.9) ||
    (!s && (levelOn || (H - y > 1.5 && c.holes.length)) && H - y > (game.drive ? 1.3 : 0.9))
  )
    return true;
  if (!s && levelOn?.under && y > H + STEP_UP_M) return true;
  for (let w of c.walls) if (H > g - 0.8 && H < g + 2 && inRect(w, X, Z)) return true;
  for (let p of c.props) if (Math.abs(H - p.y) < 1.2 && inRect(p, X, Z)) return true;
  if (!s) for (let p of c.posts) if (y < p.top - 1 && inRect(p, X, Z)) return true;
  // Zu niedrig unter einer Brücke
  for (let d of c.strips)
    if (d !== s && !d.under) {
      let h = stripHeight(d, X, Z);
      if (h !== null && h > y + STEP_UP_M && h - d.thick - y < 1.9) return true;
    }
  return s ? false : null;
}
// Für die Kamera: freier Blick über Geländer, aber nicht durch die Wände der Unterführung
export function cameraSolid(X, Z) {
  if (!levelOn) return solid(X, Z);
  let c = levelAt(X, Z),
    g = game.ground(X, Z);
  if (levelOn.under) {
    for (let s of c?.strips || [])
      if (s.under) {
        let y = stripHeight(s, X, Z);
        if (y !== null && Math.abs(y - levelY) < 2.8) return false;
      }
    return levelY < g - 1.4 || solid(X, Z);
  }
  return levelY - g > 6 ? false : game.districtSolid(X, Z);
}
// Höhe der Kamera: über dem Boden darunter, unter der Decke
export function cameraHeight(X, Z, y) {
  let c = levelAt(X, Z),
    H = levelY ?? game.ground(game.x, game.z),
    p = null;
  if (levelOn?.under && c) {
    let n = 9;
    for (let s of c.strips)
      if (s.under) {
        let h = stripHeight(s, X, Z);
        if (h !== null && Math.abs(h - H) < n) {
          n = Math.abs(h - H);
          p = h;
        }
      }
    if (p !== null) return inHole(c, X, Z) ? Math.max(y, p + 0.6) : Math.max(p + 0.6, Math.min(y, p + 1.85));
  }
  p = c ? levelPick(X, Z, H + 1.5, 1.3) : game.ground(X, Z);
  if (p === null) p = H;
  y = Math.max(y, p + 0.6);
  if (!c) return y;
  if (levelHit?.under && !inHole(c, X, Z)) return Math.min(y, p + 2.3);
  for (let d of c.strips)
    if (!d.under && d !== levelHit) {
      let h = stripHeight(d, X, Z);
      if (h !== null && h > H + 1.9) y = Math.min(y, Math.max(p + 0.6, h - d.thick - 0.2));
    }
  return y;
}
// Bäume, Laternen und Fahrzeuge auf einer anderen Höhe stören nicht
export function sameLevel(X, Z) {
  return !levelOn || Math.abs(game.ground(X, Z) - levelY) < 2.5;
}
export function sameHeight(y) {
  return y == null || Math.abs(y - (levelY ?? game.ground(game.x, game.z))) < 2.5;
}
export function feet() {
  return levelY ?? game.ground(game.x, game.z);
}
export function levelReset() {
  levelY = levelOn = null;
}
// Etwas so prüfen, als stünde man auf dem gewöhnlichen Boden (Sprung per Karte)
export function onGround(fn) {
  let keep = [levelY, levelOn];
  levelReset();
  try {
    return fn();
  } finally {
    [levelY, levelOn] = keep;
  }
}
export function levelStep() {
  if (hypot(game.x - levelX, game.z - levelZ) > 4) levelReset();
  levelX = game.x;
  levelZ = game.z;
  let y = levelPick(game.x, game.z, levelY ?? game.ground(game.x, game.z));
  levelOn = y === null ? null : levelHit;
  levelY = y ?? game.ground(game.x, game.z);
  if (game.drive && game.ride) game.ride.y = levelY;
  // Unter dem Boden bleibt die übrige Stadt ausgeblendet
  let deep = !!levelOn?.ring;
  if (deep != levelDeep || deep) {
    levelDeep = deep;
    for (let o of coreParts) o.visible = coreShown && !deep;
    for (let t of districts.tiles.values())
      if (t.group) t.group.visible = !deep || tileDistance(t, game.x, game.z) < 30;
  }
}
// Räder eines Fahrzeugs: ve.y wird mitgeführt, nach einem Sprung gilt der Boden
export function wheelHeight(ve, X, Z) {
  return levelPick(X, Z, ve.y, 1) ?? ve.y;
}
export function trackVehicle(ve) {
  if (ve === game.ride) ve.y = feet();
  else {
    if (ve.y == null || hypot(ve.x - ve.lx, ve.z - ve.lz) > 12)
      ve.y = ve.ai?.path[0]?.deck
        ? (deckTop(ve.x, ve.z) ?? game.ground(ve.x, ve.z))
        : game.ground(ve.x, ve.z);
    ve.y = levelPick(ve.x, ve.z, ve.y) ?? ve.y;
  }
  ve.lx = ve.x;
  ve.lz = ve.z;
}
// Brücke an dieser Stelle, für Verkehr und Passanten: Höhe der obersten Fahrbahn, sonst der Boden
export function deckTop(X, Z) {
  return levelPick(X, Z, 1e4);
}
// Gemalte Strassen und Gleise: Brücken nur dort, wo sie auf dem Boden aufliegen
export function roadsOnGround(t, list, at) {
  let out = [];
  for (let r of list) {
    if (!r[at]) {
      out.push(r);
      continue;
    }
    let p = r.at(-1),
      part = null,
      put = () => {
        if (part?.length > 2) out.push([...r.slice(0, -1), part]);
        part = null;
      };
    for (let i = 2; i < p.length; i += 2) {
      let m = Math.ceil(hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 250) || 1;
      for (let q = i > 2 ? 1 : 0; q <= m; q++) {
        let X = p[i - 2] + ((p[i] - p[i - 2]) * q) / m,
          Z = p[i - 1] + ((p[i + 1] - p[i - 1]) * q) / m,
          a = t.cx + X / 100,
          b = t.cz + Z / 100;
        if (deckTop(a, b) - game.ground(a, b) < 0.7) (part ||= []).push(X, Z);
        else put();
      }
    }
    put();
  }
  return out;
}
// ---------- Unterführungen
// Öffnungen im Boden: der Shader lässt sie weg
export function cutHoles(m, t) {
  let list = levels.holes.filter(({ frame, halfLength, halfWidth }) => {
    const reach = 110 + halfLength + halfWidth;
    return Math.abs(frame.x - t.cx) < reach && Math.abs(frame.z - t.cz) < reach;
  });
  if (!list.length) return m;
  let n = list.length,
    A = list.map((h) => new T.Vector4(h.frame.x, h.frame.z, h.frame.ux, h.frame.uz)),
    B = list.map((h) => new T.Vector2(h.halfLength, h.halfWidth)),
    inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    inner(s, r);
    s.uniforms.holeA = { value: A };
    s.uniforms.holeB = { value: B };
    s.fragmentShader =
      'uniform vec4 holeA[' +
      n +
      '];uniform vec2 holeB[' +
      n +
      '];\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        'for(int i=0;i<' +
          n +
          ';i++){vec2 d=vGrit-holeA[i].xy;if(abs(dot(d,holeA[i].zw))<holeB[i].x&&abs(d.y*holeA[i].z-d.x*holeA[i].w)<holeB[i].y)discard;}\n#include <map_fragment>',
      );
  };
  m.customProgramCacheKey = () => 'boden' + n;
  return m;
}
export function setup() {
  levelY = null;
  levelOn = null;
  levelHit = null;
  levelDeep = false;
  levelX = 1e9;
  levelZ = 1e9;
  {
    // ---------- Brücken
    const concrete = 0xb4afa4,
      stoneTone = 0xa69c88,
      steel = 0x74858a,
      deckMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 });
    const fence = mat(
      tex(128, 64, (g, f, w, h) => {
        g.clearRect(0, 0, w, h);
        f(0, 0, w, 7, '#5b6468');
        f(0, 52, w, 5, '#5b6468');
        for (let i = 0; i < 8; i++) f(i * 16 + 6, 4, i % 8 ? 3 : 7, 60, '#5b6468');
      }),
    );
    fence.alphaTest = 0.4;
    fence.map.wrapT = T.ClampToEdgeWrapping;
    const shares = new Map(),
      share = (X, Z) => {
        let k = tileKey(X, Z);
        if (!shares.has(k)) {
          shares.set(k, []);
          landmark(k, (t, group) => draw(k, group));
        }
        return shares.get(k);
      };
    let P,
      K,
      F,
      U,
      P0,
      K0,
      tone = new T.Color();
    // Fahrbahnen eigens: körnig und ohne Schattenwurf, sonst flimmern sie
    const deckTopMat = withGrit(
        new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 }),
      ),
      topSide = (fn) => {
        let keep = [P, K];
        P = P0;
        K = K0;
        fn();
        [P, K] = keep;
      };
    const col = (c) => {
        tone.set(c);
      },
      face = (a, b, c, d) => {
        P.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (let i = 0; i < 6; i++) K.push(tone.r, tone.g, tone.b);
      };
    const wire = (a, b, l0, l1, H = 1.05) => {
      let A = [a[0], a[1] + H, a[2]],
        B = [b[0], b[1] + H, b[2]];
      F.push(...a, ...b, ...B, ...a, ...B, ...A);
      U.push(l0, 0, l1, 0, l1, 1, l0, 0, l1, 1, l0, 1);
    };
    // Quader zwischen zwei Punkten, w breit und h hoch
    const beam = (a, b, w, h, c) => {
      col(c);
      let d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
        s = new T.Vector3(-d.z, 0, d.x);
      if (s.lengthSq() < 0.01) s.set(1, 0, 0);
      s.normalize();
      let u = new T.Vector3().crossVectors(s, d).multiplyScalar(h / 2);
      s.multiplyScalar(w / 2);
      let q = (p, i, j) => [p[0] + s.x * i + u.x * j, p[1] + s.y * i + u.y * j, p[2] + s.z * i + u.z * j],
        r = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ];
      r.forEach((e, i) => {
        let f = r[(i + 1) % 4];
        face(q(a, ...e), q(a, ...f), q(b, ...f), q(b, ...e));
      });
      face(...r.map((e) => q(a, ...e)));
      face(...r.map((e) => q(b, ...e)));
    };
    // Pfeiler: oben schmal, unten breiter
    const pier = (p, lo, hi, top, c, w = 0.55, slope = 0.012) => {
      col(c);
      let { x: X, z: Z, ux, uz } = p,
        at = (l, q, y) => [X + ux * l - uz * q, y, Z + uz * l + ux * q],
        e = (top - p.g) * slope,
        y = p.g - 1.5,
        A = [
          [-w, lo],
          [w, lo],
          [w, hi],
          [-w, hi],
        ],
        B = [
          [-w - e, lo - e],
          [w + e, lo - e],
          [w + e, hi + e],
          [-w - e, hi + e],
        ];
      A.forEach((a, i) => {
        let j = (i + 1) % 4;
        face(at(...B[i], y), at(...B[j], y), at(...A[j], top), at(...a, top));
      });
    };
    function draw(k, group) {
      P0 = [];
      K0 = [];
      P = [];
      K = [];
      F = [];
      U = [];
      for (let f of shares.get(k)) f();
      let add = (p, name, q, n, m) => {
        if (!p.length) return;
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.setAttribute(name, new T.Float32BufferAttribute(q, n));
        g.computeVertexNormals();
        mesh(g, m, 0, 0, 0, group).castShadow = m !== deckTopMat;
      };
      add(P, 'color', K, 3, deckMat);
      add(P0, 'color', K0, 3, deckTopMat);
      add(F, 'uv', U, 2, fence);
    }

    for (let [kind, half, thick, flags, style, name, p, rail, posts, [lo, hi]] of DECK_DATA) {
      half /= 10;
      thick /= 10;
      lo /= 10;
      hi /= 10;
      kind = DECK_KINDS[kind];
      let n = p.length / 3,
        Q = [],
        main = !(flags & 4),
        base = style == 'stone' || style == 'viaduct' ? stoneTone : style == 'truss' ? steel : concrete;
      for (let i = 0; i < n; i++) Q.push([p[i * 3] / 10, p[i * 3 + 1] / 10, p[i * 3 + 2] / 100]);
      // Gehrung an den Knicken
      let dir = Q.slice(1).map(([X, Z], i) => {
          let a = X - Q[i][0],
            b = Z - Q[i][1],
            l = hypot(a, b) || 1;
          return [a / l, b / l, l];
        }),
        N = Q.map((q, i) => {
          let a = dir[Math.max(0, i - 1)],
            b = dir[Math.min(n - 2, i)],
            X = a[0] + b[0],
            Z = a[1] + b[1],
            l = hypot(X, Z) || 1,
            k = Math.min(2, 1 / Math.max(0.3, (X * b[0] + Z * b[1]) / l));
          return [(-Z / l) * k, (X / l) * k, Math.sqrt(Math.max(0, k * k - 1))];
        });
      let deck = { list: 'strips', name, style, strips: [] },
        rw = (ROAD_STYLE[kind]?.[0] || 3.4) / 2,
        S0 = 0;
      dir.forEach(([ux, uz, len], i) => {
        let a = Q[i],
          b = Q[i + 1],
          L0 = S0;
        S0 += len;
        addStrip(a[0], a[1], b[0], b[1], a[2] + 0.04, b[2] + 0.04, half, {
          thick,
          name,
          pre: i ? N[i][2] * half + 0.05 : 0.4,
          post: i < n - 2 ? N[i + 1][2] * half + 0.05 : 0.4,
        });
        // Zeichnen, aufgeteilt auf die Kacheln
        share((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).push(() => {
          let y0 = a[2] + (main ? 0.05 : 0.02),
            y1 = b[2] + (main ? 0.05 : 0.02),
            at = (o, d) => [a[0] + N[i][0] * o, y0 + d, a[1] + N[i][1] * o],
            bt = (o, d) => [b[0] + N[i + 1][0] * o, y1 + d, b[1] + N[i + 1][1] * o],
            strip = (o, d, q, e) => face(at(o, d), at(q, e), bt(q, e), bt(o, d)),
            walk = half > rw + 0.45 && kind != 'rail';
          topSide(() => {
            if (kind == 'rail') {
              col(0x857b6f);
              strip(-half, 0, half, 0);
              for (let s of [-0.75, 0.75]) {
                col(0xb9b4ac);
                strip(s - 0.05, 0.16, s + 0.05, 0.16);
                col(0x6b5f54);
                strip(s - 0.05, 0.16, s - 0.05, 0);
                strip(s + 0.05, 0.16, s + 0.05, 0);
              }
              col(0x5e5348);
              for (let d = 0.4; d < len; d += 1.3) {
                let X = a[0] + ux * d,
                  Z = a[1] + uz * d,
                  y = y0 + ((y1 - y0) * d) / len + 0.03,
                  c = (l, q) => [X + ux * l - uz * q, y, Z + uz * l + ux * q];
                face(c(-0.13, -1.2), c(0.13, -1.2), c(0.13, 1.2), c(-0.13, 1.2));
              }
            } else {
              let r = walk ? rw : half;
              col(ROAD_STYLE[kind][1]);
              strip(-r, 0, r, 0);
              if (walk)
                for (let s of [-1, 1]) {
                  col(kind == 'motorway' ? 0x8b8880 : 0xc9c4ba);
                  strip(s * (r + 0.18), 0.01, s * half, 0.01);
                  col(0xa7a196);
                  strip(s * r, 0.03, s * (r + 0.18), 0.03);
                }
              if (!(flags & 2)) {
                col(0xe9e6dc);
                for (let d = 2; d + 3 < len + 2 && d < len; d += 7) {
                  let e = Math.min(len, d + 3),
                    q = (l, o) => [
                      a[0] + ux * l - uz * o,
                      y0 + ((y1 - y0) * l) / len + 0.02,
                      a[1] + uz * l + ux * o,
                    ];
                  face(q(d, -0.08), q(e, -0.08), q(e, 0.08), q(d, 0.08));
                }
              }
            }
          });
          col(base);
          strip(-half, -thick, half, -thick);
          for (let s of [-1, 1]) {
            let open = rail[i] & (s < 0 ? 1 : 2),
              e = s * half,
              y = open ? 0.14 : 0;
            col(base);
            strip(e, y, e, -thick);
            if (!open) continue;
            strip(e, y, e - s * 0.28, y);
            strip(e - s * 0.28, y, e - s * 0.28, 0);
            if (kind == 'motorway' || style == 'stone') {
              strip(e - s * 0.28, 0.1, e - s * 0.28, 0.95);
              strip(e, 0.1, e, 0.95);
              strip(e - s * 0.28, 0.95, e, 0.95);
            } else wire(at(e - s * 0.12, y), bt(e - s * 0.12, y), L0 / 2, S0 / 2);
          }
          // Gedeckte Holzbrücke
          if (flags & 1) {
            let h = half - 0.1;
            for (let s of [-1, 1]) {
              col(0x6e5238);
              strip(s * h, 0, s * h, 1.5);
              strip(s * h, 2.5, s * h, 2.9);
              col(0x5a4634);
              strip(s * (h + 0.7), 2.7, 0, 4.3);
              for (let d = 0; d <= len; d += 2.5) {
                let c = (q) => [a[0] + ux * d - uz * q, 0, a[1] + uz * d + ux * q],
                  f = c(s * h),
                  y = y0 + ((y1 - y0) * d) / len;
                beam([f[0], y, f[2]], [f[0], y + 2.9, f[2]], 0.2, 0.2, 0x6e5238);
              }
            }
          }
        });
      });
      // Pfeiler und besondere Bauformen
      let B = posts.map(([X, Z, g, h, a]) => ({
          list: 'posts',
          x: X / 10,
          z: Z / 10,
          g: g / 10,
          h: h / 10,
          top: h / 10 - thick,
          ux: sin(a),
          uz: -cos(a),
          a: 0.9,
          b: (hi - lo) / 2,
        })),
        arched = style == 'stone' || style == 'viaduct';
      if (style == 'arch') {
        // Fürstenlandbrücke: grosser Bogen über der Sitter, Ständer darauf
        let mid = B.reduce((m, p) => (p.g < m.g ? p : m), B[0]),
          R0 = 67,
          foot = mid.g + 7,
          crown = mid.top - 1.2,
          rise = crown - foot,
          curve = (s) => crown - rise * (s / R0) ** 2,
          off = (p) => (p.x - mid.x) * mid.ux + (p.z - mid.z) * mid.uz;
        for (let p of B) {
          let s = off(p);
          if (Math.abs(s) < R0 - 4) {
            p.g = curve(s) + 1.5;
            p.up = true;
          }
        }
        share(mid.x, mid.z).push(() => {
          for (let s of [-1, 1])
            for (let i = -10; i < 10; i++) {
              let q = (j) => {
                let l = (j / 10) * R0,
                  o = (lo + hi) / 2 + s * (hi - lo) * 0.3;
                return [mid.x + mid.ux * l - mid.uz * o, curve(l), mid.z + mid.uz * l + mid.ux * o];
              };
              beam(q(i), q(i + 1), (hi - lo) * 0.28, 2.2 + Math.abs(i + 0.5) * 0.12, concrete);
            }
        });
        for (let e of [-R0, R0])
          addPost(
            { x: mid.x + mid.ux * e, z: mid.z + mid.uz * e, ux: mid.ux, uz: mid.uz },
            { halfLength: 3, halfWidth: (hi - lo) / 2, top: crown },
            6,
          );
      }
      for (let p of B) {
        let o = (lo + hi) / 2;
        p.x0 = p.x;
        p.z0 = p.z;
        if (!p.up)
          addPost(
            p,
            { halfLength: arched ? 1.9 : style == 'truss' ? 2.6 : 0.95, halfWidth: p.b, top: p.top },
            7,
            o,
          );
        if (!arched)
          share(p.x, p.z).push(() => {
            let tall = p.top - p.g;
            if (style == 'truss') pier(p, lo - 0.4, hi + 0.4, p.top - (p.belly || 0), stoneTone, 1.7, 0.028);
            else if (p.up) {
              for (let s of [lo + 1.2, hi - 1.2])
                pier({ ...p, g: p.g + 1.5 }, s - 0.4, s + 0.4, p.top, concrete, 0.4, 0);
            } else {
              let w = hi - lo;
              if ((w > 7 && tall > 5 && kind != 'motorway') || w > 22) {
                for (let s of w > 22
                  ? [lo + w * 0.18, lo + w * 0.5, lo + w * 0.82]
                  : [lo + w * 0.22, lo + w * 0.78])
                  pier(p, s - 0.55, s + 0.55, p.top - 0.7, concrete, tall > 25 ? 0.9 : 0.5, 0.008);
                beam(
                  [p.x - p.uz * (lo + 0.5), p.top - 0.4, p.z + p.ux * (lo + 0.5)],
                  [p.x - p.uz * (hi - 0.5), p.top - 0.4, p.z + p.ux * (hi - 0.5)],
                  1.1,
                  0.8,
                  concrete,
                );
              } else
                pier(
                  p,
                  lo + w * 0.2,
                  hi - w * 0.2,
                  p.top,
                  concrete,
                  tall > 25 ? 1.3 : 0.45,
                  tall > 25 ? 0.014 : 0,
                );
            }
          });
      }
      if (arched && B.length) {
        // gemauerte Bögen von Pfeiler zu Pfeiler
        let f = B[0],
          s = (p) => (p.x - f.x) * f.ux + (p.z - f.z) * f.uz,
          ends = [Q[0], Q[n - 1]]
            .map(([X, Z, h]) => ({ x: X, z: Z, g: game.ground(X, Z), top: h - thick, ux: f.ux, uz: f.uz }))
            .sort((a, b) => s(a) - s(b)),
          row = [ends[0], ...B.sort((a, b) => s(a) - s(b)), ends[1]],
          w = 1.6;
        row.slice(1).forEach((q, i) =>
          share((q.x + row[i].x) / 2, (q.z + row[i].z) / 2).push(() => {
            let p = row[i],
              l = hypot(q.x - p.x, q.z - p.z),
              ux = (q.x - p.x) / l,
              uz = (q.z - p.z) / l,
              r = l / 2 - w,
              rise = Math.min(r, Math.max(1.5, p.top - 1 - Math.min(p.top, q.top) + r)),
              at = (d, o, y) => [p.x + ux * d - uz * o, y, p.z + uz * d + ux * o],
              top = (d) => p.top + ((q.top - p.top) * d) / l,
              arc = (d) => {
                let k = (d - l / 2) / r;
                return Math.abs(k) >= 1 ? -1 : top(d) - 0.9 - rise + rise * Math.sqrt(1 - k * k);
              },
              M = 12;
            for (let j = 0; j < M; j++) {
              let c = l / 2 - r * Math.cos((j / M) * PI),
                d = l / 2 - r * Math.cos(((j + 1) / M) * PI),
                y = Math.max(arc(c + 1e-4), top(c) - 0.9 - rise),
                v = Math.max(arc(d - 1e-4), top(d) - 0.9 - rise);
              for (let o of [lo, hi]) {
                col(j % 2 ? stoneTone : 0x9c927f);
                face(at(c, o, y), at(d, o, v), at(d, o, top(d)), at(c, o, top(c)));
              }
              col(0x8d8472);
              face(at(c, lo, y), at(d, lo, v), at(d, hi, v), at(c, hi, y));
            }
            if (i) pier({ ...p, ux, uz }, lo, hi, top(0), stoneTone, w, 0.016);
          }),
        );
      }
      if (style == 'truss' && B.length > 3) {
        // Fischbauchträger der Südostbahn über der Sitter
        let a = B[2],
          b = B[3],
          l = hypot(b.x - a.x, b.z - a.z),
          ux = (b.x - a.x) / l,
          uz = (b.z - a.z) / l;
        share((a.x + b.x) / 2, (a.z + b.z) / 2).push(() => {
          let M = 14,
            at = (j, o, y) => [
              a.x + (ux * l * j) / M - uz * o,
              a.top + ((b.top - a.top) * j) / M - 0.2 - y,
              a.z + (uz * l * j) / M + ux * o,
            ],
            sag = (j) => 1 + 11.5 * (1 - ((2 * j) / M - 1) ** 2);
          for (let o of [lo + 0.3, hi - 0.3])
            for (let j = 0; j < M; j++) {
              beam(at(j, o, sag(j)), at(j + 1, o, sag(j + 1)), 0.5, 0.6, steel);
              beam(at(j, o, 0), at(j + 1, o, 0), 0.45, 0.6, steel);
              if (j) beam(at(j, o, 0), at(j, o, sag(j)), 0.3, 0.3, steel);
              beam(
                j < M / 2 ? at(j, o, 0) : at(j + 1, o, 0),
                j < M / 2 ? at(j + 1, o, sag(j + 1)) : at(j, o, sag(j)),
                0.25,
                0.25,
                steel,
              );
            }
          for (let j = 1; j < M; j++)
            beam(at(j, lo + 0.3, sag(j)), at(j, hi - 0.3, sag(j)), 0.25, 0.25, steel);
        });
      }
      DECKS.push(deck);
    }
  }
  setupUnderpasses(content.underpasses);
}

// The pictures are painted when the first underpass is drawn, this keeps the order of the random numbers
function setupUnderpasses(all) {
  let materials;
  for (const underpass of all.underpasses) {
    const layout = createLayout(underpass);
    addToLevels(layout, levels);
    landmark(underpass.tile, (_tile, group) => {
      materials ||= createMaterials(all, rand, DETAIL.big);
      group.add(createUnderpass(underpass, layout, all.shopFronts, materials));
    });
  }
}
