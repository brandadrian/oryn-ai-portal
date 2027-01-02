// SANGAL ONE · Flächen über und unter dem Boden: Brücken (deck-data.js) und Unterführungen. Aufbau: docs/districts.md
// Welche Höhe gilt, hängt davon ab, wo man schon steht: levelY ist die Höhe der Füsse oder Räder, levelOn die Brücke oder Unterführung darunter (sonst null)
import * as T from 'three';
import { game } from '../core/state.js';
import { PI, cos, grain, hypot, mat, mesh, rand, sin, tex } from '../core/renderer.js';
import { coreParts, coreShown, districts, inRing, tileDistance, tileKey } from './districts.js';
import { solid } from '../people/player.js';
import { ROAD_STYLE, landmark, withGrit } from './district-build.js';
import { DECK_DATA, DECK_KINDS } from './deck-data.js';
import { DETAIL } from '../core/quality/levels.js';

export let levelY, levelOn, levelHit, levelDeep, levelX, levelZ, underpass;
export const STEP_UP = 0.7;
export const LEVEL_CELL = 25;
export const levelCells = new Map();
export const DECKS = [];
export const HOLES = [];
export function levelAt(X, Z) {
  return levelCells.get(Math.floor(X / LEVEL_CELL) + ',' + Math.floor(Z / LEVEL_CELL));
}
export function levelAdd(x0, x1, z0, z1, what) {
  for (let i = Math.floor(x0 / LEVEL_CELL); i <= Math.floor(x1 / LEVEL_CELL); i++)
    for (let j = Math.floor(z0 / LEVEL_CELL); j <= Math.floor(z1 / LEVEL_CELL); j++) {
      let k = i + ',' + j;
      if (!levelCells.has(k)) levelCells.set(k, { strips: [], posts: [], walls: [], holes: [], props: [] });
      let c = levelCells.get(k);
      c[what.list].push(what);
    }
}
// Streifen: gerade Bahn mit Höhe an beiden Enden; Raum: Vieleck mit fester Höhe
export function addStrip(x, z, u, w, h0, h1, half, o) {
  let len = hypot(u - x, w - z) || 0.01,
    s = {
      list: 'strips',
      x,
      z,
      ux: (u - x) / len,
      uz: (w - z) / len,
      len,
      h0,
      h1,
      half,
      pre: 0,
      post: 0,
      ...o,
    },
    m = half + Math.max(s.pre, s.post) + 1;
  levelAdd(Math.min(x, u) - m, Math.max(x, u) + m, Math.min(z, w) - m, Math.max(z, w) + m, s);
  return s;
}
export function stripHeight(s, X, Z) {
  if (s.ring) return inRing(s.ring, X, Z) ? s.h0 : null;
  let dx = X - s.x,
    dz = Z - s.z,
    p = dx * s.ux + dz * s.uz;
  if (p < -s.pre || p > s.len + s.post || Math.abs(dz * s.ux - dx * s.uz) > s.half) return null;
  return s.h0 + (s.h1 - s.h0) * Math.max(0, Math.min(1, p / s.len));
}
export function inRect(r, X, Z) {
  let dx = X - r.x,
    dz = Z - r.z;
  return Math.abs(dx * r.ux + dz * r.uz) < r.a && Math.abs(dz * r.ux - dx * r.uz) < r.b;
}
export function inHole(c, X, Z) {
  for (let h of c.holes) if (inRect(h, X, Z)) return true;
  return false;
}
export function levelPick(X, Z, H, up = STEP_UP) {
  let c = levelAt(X, Z),
    g = game.ground(X, Z);
  levelHit = null;
  if (!c) return g;
  let best =
    inHole(c, X, Z) || (g > H + up && c.strips.some((s) => s.under && stripHeight(s, X, Z) !== null))
      ? null
      : g;
  for (let s of c.strips) {
    let y = stripHeight(s, X, Z);
    if (y !== null && y <= H + up && (best === null || y > best)) {
      best = y;
      levelHit = s;
    }
  }
  return best;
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
  if (!s && levelOn?.under && y > H + STEP_UP) return true;
  for (let w of c.walls) if (H > g - 0.8 && H < g + 2 && inRect(w, X, Z)) return true;
  for (let p of c.props) if (Math.abs(H - p.y) < 1.2 && inRect(p, X, Z)) return true;
  if (!s) for (let p of c.posts) if (y < p.top - 1 && inRect(p, X, Z)) return true;
  // Zu niedrig unter einer Brücke
  for (let d of c.strips)
    if (d !== s && !d.under) {
      let h = stripHeight(d, X, Z);
      if (h !== null && h > y + STEP_UP && h - d.thick - y < 1.9) return true;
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
  let list = HOLES.filter(
    (h) => Math.abs(h.x - t.cx) < 110 + h.a + h.b && Math.abs(h.z - t.cz) < 110 + h.a + h.b,
  );
  if (!list.length) return m;
  let n = list.length,
    A = list.map((h) => new T.Vector4(h.x, h.z, h.ux, h.uz)),
    B = list.map((h) => new T.Vector2(h.a, h.b)),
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
          levelAdd(
            mid.x + mid.ux * e - 6,
            mid.x + mid.ux * e + 6,
            mid.z + mid.uz * e - 6,
            mid.z + mid.uz * e + 6,
            {
              list: 'posts',
              x: mid.x + mid.ux * e,
              z: mid.z + mid.uz * e,
              ux: mid.ux,
              uz: mid.uz,
              a: 3,
              b: (hi - lo) / 2,
              top: crown,
            },
          );
      }
      for (let p of B) {
        let o = (lo + hi) / 2;
        p.x0 = p.x;
        p.z0 = p.z;
        if (!p.up)
          levelAdd(p.x - 7, p.x + 7, p.z - 7, p.z + 7, {
            ...p,
            x: p.x - p.uz * o,
            z: p.z + p.ux * o,
            a: arched ? 1.9 : style == 'truss' ? 2.6 : 0.95,
          });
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
  underpass = (() => {
    // Läden: Name, Farbe des Schilds, Schrift, Einrichtung
    const FRONTS = [
      ['Brezelkönig', '#f4efe4', '#a8232e', 'bake'],
      ['Starbucks', '#0e5a3c', '#ffffff', 'cafe'],
      ['Drinks of the world', '#20262b', '#f0b73c', 'shelf'],
      ['Schwyter', '#f6f1e6', '#8a4a22', 'bake'],
      ['Dunkin’', '#f5f2ee', '#e5601f', 'bake'],
      ['k kiosk', '#1e4fa0', '#ffffff', 'press'],
      ['Acento Argentino', '#2f6f94', '#ffffff', 'cafe'],
      ['Plakat'],
    ];
    let pics, signs, floorM, wallM, roofM, plainM, softM, glassM;
    function front(g, f, [name, bg, fg, kind], X, Y) {
      let any = (l) => l[Math.floor(rand() * l.length)],
        glow = (a, b, r, c) => {
          let l = g.createRadialGradient(a, b, 0, a, b, r);
          l.addColorStop(0, c);
          l.addColorStop(1, c.slice(0, 7) + '00');
          f(a - r, b - r, r * 2, r * 2, l);
        };
      g.save();
      g.beginPath();
      g.rect(X, Y, 1024, 512);
      g.clip();
      f(X, Y, 1024, 512, '#262b2e');
      if (!name || name == 'Plakat') {
        f(X, Y, 1024, 512, '#d9d4c9');
        [
          ['#c9402f', '#f4e3c3', 'Olma'],
          ['#2f6f9f', '#eef4f6', 'Säntis'],
          ['#e2b23a', '#35302a', 'Stiftsbibliothek'],
        ].forEach(([a, b, t], k) => {
          let x0 = X + 34 + k * 330;
          f(x0 - 9, Y + 26, 314, 460, '#6f7477');
          f(x0, Y + 35, 296, 442, a);
          if (k == 1) {
            g.fillStyle = b;
            g.beginPath();
            g.moveTo(x0, Y + 360);
            g.lineTo(x0 + 110, Y + 190);
            g.lineTo(x0 + 170, Y + 265);
            g.lineTo(x0 + 215, Y + 215);
            g.lineTo(x0 + 296, Y + 360);
            g.fill();
            f(x0, Y + 360, 296, 117, '#1f4f45');
          } else {
            g.fillStyle = b;
            g.beginPath();
            if (k) for (let q = 0; q < 5; q++) g.rect(x0 + 48 + q * 42, Y + 150, 30, 190);
            else g.arc(x0 + 148, Y + 230, 88, 0, 7);
            g.fill();
          }
          g.fillStyle = k == 1 ? '#fff' : b;
          g.font = 'bold 42px Arial';
          g.textAlign = 'center';
          g.fillText(t, x0 + 148, Y + 100, 270);
          f(x0 + 40, Y + 410, 216, 9, b);
          f(x0 + 70, Y + 432, 156, 7, b);
        });
        g.restore();
        return;
      }
      let top = Y + 92,
        l = g.createLinearGradient(0, top, 0, Y + 512);
      l.addColorStop(0, '#fff1d2');
      l.addColorStop(0.7, '#dcb98a');
      l.addColorStop(1, '#8d6d4c');
      g.fillStyle = l;
      g.fillRect(X, top, 1024, 420);
      let goods = {
        bake: ['#b8743a', '#d79a4e', '#8f5527', '#e6bb72'],
        shelf: ['#3f6f3a', '#8a2f2a', '#c9952f', '#27405f', '#d9d3bf', '#5f3a24'],
        press: ['#c8452f', '#2f6fa8', '#e8c341', '#e9e6df', '#3f8f5a', '#7a3f7f'],
        cafe: ['#e9e2d2', '#7a5236', '#31584a', '#c7a778'],
      }[kind];
      let rows = kind == 'shelf' ? 4 : kind == 'press' ? 4 : 2,
        wide = kind == 'cafe' ? 330 : kind == 'bake' ? 560 : 940;
      for (let r = 0; r < rows; r++) {
        let y = Y + 168 + r * (rows > 2 ? 74 : 66);
        f(X + 40, y - 58, wide, 58, '#6b4c33');
        for (let a = X + 46; a < X + 32 + wide;) {
          let w = kind == 'press' ? 34 : kind == 'shelf' ? 13 : 26,
            h = kind == 'press' ? 46 : kind == 'shelf' ? 38 + rand() * 10 : 16 + rand() * 12;
          g.fillStyle = any(goods);
          if (kind == 'bake') {
            g.beginPath();
            g.ellipse(a + w / 2, y - h / 2, w / 2 - 1, h / 2, 0, 0, 7);
            g.fill();
          } else {
            g.fillRect(a, y - h, w - 3, h);
            if (kind == 'shelf') g.fillRect(a + 3, y - h - 9, w - 9, 10);
            if (kind == 'press') f(a + 3, y - h + 4, w - 9, 9, '#ffffffb0');
          }
          a += w;
        }
        f(X + 36, y, wide + 8, 7, '#e8c892');
      }
      if (kind == 'cafe' || kind == 'bake')
        for (let k = 0; k < 3; k++) {
          let a = X + (kind == 'cafe' ? 400 : 630) + k * (kind == 'cafe' ? 180 : 118),
            w = kind == 'cafe' ? 164 : 106;
          f(a, Y + 112, w, 92, '#1f2422');
          f(a + 10, Y + 122, w - 20, 10, fg == '#ffffff' ? '#d9b46a' : fg);
          for (let r = 0; r < 5; r++) {
            f(a + 10, Y + 142 + r * 11, w * 0.5, 4, '#cfcabc');
            f(a + w - 34, Y + 142 + r * 11, 22, 4, '#cfcabc');
          }
        }
      if (kind != 'shelf') {
        let y = Y + 372;
        f(X + 24, y, 720, 112, kind == 'press' ? '#31486b' : '#5a3d29');
        f(X + 24, y - 9, 720, 12, '#eadfc9');
        if (kind != 'press') {
          f(X + 60, y - 64, 420, 56, '#dfeef066');
          f(X + 60, y - 66, 420, 5, '#9aa3a5');
          for (let a = X + 70; a < X + 470; a += 28) {
            g.fillStyle = any(goods);
            g.beginPath();
            g.ellipse(a + 10, y - 18, 12, 8, 0, 0, 7);
            g.fill();
            g.beginPath();
            g.ellipse(a + 10, y - 42, 11, 7, 0, 0, 7);
            g.fill();
          }
          f(X + 540, y - 74, 86, 66, '#9ba2a4');
          f(X + 550, y - 60, 66, 16, '#2a2f31');
        }
        // Jemand hinter der Theke
        let a = X + (kind == 'press' ? 330 : 505);
        g.fillStyle = '#3a3f46';
        g.fillRect(a - 24, y - 78, 48, 70);
        g.fillStyle = '#d9a884';
        g.beginPath();
        g.arc(a, y - 98, 19, 0, 7);
        g.fill();
        g.fillStyle = '#4a3324';
        g.beginPath();
        g.arc(a, y - 104, 19, 3.14, 6.29);
        g.fill();
      }
      for (let a = X + 110; a < X + 1000; a += 200) {
        f(a - 1, top, 3, 26, '#3a3d3e');
        glow(a, top + 34, 90, '#fff6dccc');
        f(a - 15, top + 24, 30, 10, '#3a3d3e');
      }
      // Spiegelung im Glas
      g.globalAlpha = 0.1;
      g.fillStyle = '#fff';
      for (let a of [120, 520, 800]) {
        g.beginPath();
        g.moveTo(X + a, Y + 512);
        g.lineTo(X + a + 210, top);
        g.lineTo(X + a + 290, top);
        g.lineTo(X + a + 80, Y + 512);
        g.fill();
      }
      g.globalAlpha = 1;
      f(X, Y, 1024, 92, bg);
      f(X, Y + 86, 1024, 6, '#00000030');
      g.fillStyle = fg;
      g.font = 'bold 62px Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(name, X + 512, Y + 47, 940);
      g.restore();
    }
    function materials() {
      if (pics) return;
      let basic = (map, more) =>
          new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true, ...more }),
        K = DETAIL.big ? 1 : 0.5;
      pics = basic(
        tex(2048 * K, 2048 * K, (g, f) => {
          g.scale(K, K);
          FRONTS.forEach((n, i) => front(g, f, n, (i % 2) * 1024, (i >> 1) * 512));
        }),
      );
      pics.map.anisotropy = 8;
      signs = new Map();
      // Bodenplatten in versetzten Bahnen, Decke und Stützen aus Sichtbeton
      floorM = basic(
        tex(512, 512, (g, f) => {
          for (let j = 0; j < 8; j++)
            for (let i = -1; i < 4; i++) {
              let v = rand() * 20,
                X = (i + (j % 3) / 3) * 128 + (j % 2) * 40;
              for (let W of [0, 512]) {
                f(X + W, j * 64, 128, 64, `rgb(${178 + v},${166 + v},${148 + v})`);
                f(X + W, j * 64, 128, 1.6, '#8d8170');
                f(X + W, j * 64, 1.6, 64, '#8d8170');
              }
            }
          for (let i = 0; i < 60; i++) f(rand() * 512, rand() * 512, 20 + rand() * 70, 1, '#ffffff18');
          grain(g, 16);
        }),
      );
      wallM = basic(
        tex(512, 512, (g, f) => {
          f(0, 0, 512, 512, '#dcd8ce');
          for (let i = 0; i < 4; i++) {
            let v = rand() * 10;
            f(i * 128, 0, 128, 512, `rgb(${214 + v},${209 + v},${199 + v})`);
            f(i * 128, 0, 2, 512, '#a9a498');
          }
          f(0, 0, 512, 2, '#a9a498');
          grain(g, 9);
        }),
      );
      roofM = basic(
        tex(512, 512, (g, f) => {
          f(0, 0, 512, 512, '#c4c0b6');
          for (let i = 0; i < 8; i++) {
            let v = rand() * 16;
            f(i * 64, 0, 64, 512, `rgb(${186 + v},${182 + v},${172 + v})`);
            f(i * 64, 0, 1.5, 512, '#8b877d');
          }
          for (let i = 0; i < 160; i++)
            f(rand() * 512, rand() * 512, 2 + rand() * 3, 2 + rand() * 3, '#7f7b7160');
          grain(g, 18);
        }),
      );
      // Weicher Verlauf: dunkel als Schatten, hell als Lichtschein
      softM = basic(
        tex(8, 64, (g, f) => {
          let l = g.createLinearGradient(0, 0, 0, 64);
          l.addColorStop(0, '#ffffff00');
          l.addColorStop(1, '#ffffff90');
          g.clearRect(0, 0, 8, 64);
          f(0, 0, 8, 64, l);
        }),
        { transparent: true, depthWrite: false },
      );
      softM.map.wrapT = T.ClampToEdgeWrapping;
      glassM = new T.MeshBasicMaterial({
        color: 0xbcd6dc,
        transparent: true,
        opacity: 0.3,
        side: T.DoubleSide,
        depthWrite: false,
      });
      plainM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    }
    function signPic(text) {
      if (signs.has(text)) return signs.get(text);
      let clock = text == 'Uhr',
        m = new T.MeshBasicMaterial({
          side: T.DoubleSide,
          map: clock
            ? tex(256, 256, (g, f) => {
                f(0, 0, 256, 256, '#3c4043');
                g.translate(128, 128);
                g.fillStyle = '#fff';
                g.beginPath();
                g.arc(0, 0, 122, 0, 7);
                g.fill();
                for (let i = 0; i < 60; i++) {
                  i % 5 ? f(-2, -112, 4, 10, '#111') : f(-5, -112, 10, 30, '#111');
                  g.rotate(PI / 30);
                }
                g.rotate(5.25);
                f(-7, -72, 14, 98, '#111');
                g.rotate(-4.2);
                f(-5, -104, 10, 130, '#111');
                g.rotate(2.6);
                f(-2, -74, 4, 108, '#d8232a');
                g.fillStyle = '#d8232a';
                g.beginPath();
                g.arc(0, -74, 13, 0, 7);
                g.fill();
              })
            : text == 'Abfahrt'
              ? tex(1024, 512, (g, f) => {
                  f(0, 0, 1024, 512, '#14255e');
                  g.fillStyle = '#fff';
                  g.font = 'bold 46px Arial';
                  g.fillText('Abfahrt', 30, 58);
                  g.font = 'bold 32px Arial';
                  [
                    ['12.04', 'IC 1', 'Winterthur  Zürich HB  Genève-Aéroport', '1'],
                    ['12.06', 'S 2', 'Rorschach  Altstätten SG', '3'],
                    ['12.10', 'S 1', 'Wil SG  Gossau SG', '4'],
                    ['12.14', 'S 4', 'Herisau  Wattwil  Uznach', '5'],
                    ['12.25', 'IR 13', 'Rorschach  Sargans  Chur', '2'],
                    ['12.28', 'EC', 'Bregenz  München Hbf', '3'],
                    ['12.33', 'S 5', 'Weinfelden  Romanshorn', '6'],
                  ].forEach((r, i) => {
                    let y = 124 + i * 56;
                    if (i % 2 == 0) f(0, y - 40, 1024, 56, '#1d3178');
                    g.fillStyle = '#ffe14a';
                    g.fillText(r[0], 30, y);
                    g.fillStyle = '#fff';
                    f(150, y - 30, 84, 38, i % 3 ? '#3f63c0' : '#d8232a');
                    g.fillStyle = '#fff';
                    g.fillText(r[1], 158, y, 70);
                    g.fillText(r[2], 258, y, 620);
                    g.fillText(r[3], 950, y);
                  });
                })
              : tex(1024, 128, (g, f) => {
                  f(0, 0, 1024, 128, text[0] == '!' ? '#12804a' : '#25348a');
                  g.fillStyle = '#fff';
                  g.font = 'bold 76px Arial';
                  g.textBaseline = 'middle';
                  let [l, r] = text.replace('!', '').split('|');
                  g.fillText(l, 34, 68, r ? 560 : 950);
                  if (r) {
                    g.textAlign = 'right';
                    g.fillText(r, 990, 68, 400);
                  }
                }),
        });
      m.map.anisotropy = 8;
      signs.set(text, m);
      return m;
    }
    return (o) => {
      let { floor, high, name } = o,
        rooms = o.rooms.map(([p, y = floor]) => {
          let q = Float32Array.from(p.flat()),
            X = p.map((e) => e[0]),
            Z = p.map((e) => e[1]),
            s = { list: 'strips', ring: q, pts: p, h0: y, under: true, name };
          levelAdd(Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), s);
          return s;
        });
      let ways = [];
      for (let [X, Z, U, V, w, y0, y1, open, g, kind, sign] of o.ways) {
        let s = addStrip(X, Z, U, V, y0, y1, w / 2, {
          under: true,
          name,
          pre: 0.9,
          post: 0.35,
          kind,
          sign,
          open,
          g,
          top: open < hypot(U - X, V - Z) - 0.1,
        });
        ways.push(s);
        if (s.top) {
          let a = (s.len - s.open) / 2,
            m = s.open + a,
            h = { list: 'holes', x: X + s.ux * m, z: Z + s.uz * m, ux: s.ux, uz: s.uz, a, b: s.half };
          hole(h);
          // Brüstung an den Seiten und am unteren Ende
          let wall = (l, q, a, b) => {
            let X1 = X + s.ux * l - s.uz * q,
              Z1 = Z + s.uz * l + s.ux * q;
            levelAdd(X1 - a - b, X1 + a + b, Z1 - a - b, Z1 + a + b, {
              list: 'walls',
              x: X1,
              z: Z1,
              ux: s.ux,
              uz: s.uz,
              a,
              b,
            });
          };
          for (let e of [-1, 1]) wall(m, e * (s.half + 0.1), a, 0.12);
          wall(s.open - 0.1, 0, 0.12, s.half + 0.2);
        }
      }
      for (let [X, Z, U, V, w] of o.cuts || []) {
        let l = hypot(U - X, V - Z);
        hole({
          list: 'holes',
          x: (X + U) / 2,
          z: (Z + V) / 2,
          ux: (U - X) / l,
          uz: (V - Z) / l,
          a: l / 2,
          b: w / 2,
        });
      }
      for (let [X, Z, kind, turn = 0] of o.things || []) {
        let [a, b] = {
          column: [0.34, 0.34],
          seat: [1.15, 1.15],
          ticket: [0.9, 0.4],
          bin: [0.55, 0.3],
          board: [1.3, 0.15],
          info: [0.25, 0.2],
          locker: [2.4, 0.35],
          plant: [0.5, 0.5],
          table: [0.75, 0.75],
        }[kind] || [0, 0];
        if (a)
          levelAdd(X - 3, X + 3, Z - 3, Z + 3, {
            list: 'props',
            x: X,
            z: Z,
            ux: sin(turn),
            uz: -cos(turn),
            a: kind == 'column' || kind == 'seat' || kind == 'plant' || kind == 'table' ? a : b,
            b: a,
            y: floor,
          });
      }
      function hole(h) {
        HOLES.push(h);
        let m = h.a + h.b;
        levelAdd(h.x - m, h.x + m, h.z - m, h.z + m, h);
      }
      function draw(group) {
        materials();
        let sets = new Map(),
          c = new T.Color();
        let face = (m, a, b, d, e, uv, light = 0xffffff) => {
            if (!sets.has(m)) sets.set(m, [[], [], []]);
            let [p, u, k] = sets.get(m);
            p.push(...a, ...b, ...d, ...a, ...d, ...e);
            for (let i of [0, 1, 2, 0, 2, 3]) u.push(...uv[i]);
            c.set(light);
            for (let i = 0; i < 6; i++) k.push(c.r, c.g, c.b);
          },
          flat = [
            [0, 0],
            [0, 0],
            [0, 0],
            [0, 0],
          ];
        const LINE = 0xf4f2ea;
        let post = (p, h, r, c) => {
          let q = (i, j, y) => [p[0] + i * r, p[1] + y, p[2] + j * r];
          for (let [a, b] of [
            [
              [-1, -1],
              [1, -1],
            ],
            [
              [1, -1],
              [1, 1],
            ],
            [
              [1, 1],
              [-1, 1],
            ],
            [
              [-1, 1],
              [-1, -1],
            ],
          ])
            face(plainM, q(...a, 0), q(...b, 0), q(...b, h), q(...a, h), flat, c);
        };
        let ring = (p, r0, r1, c, n = 20) => {
          let q = (r, i) => [p[0] + r * sin((i / n) * PI * 2), p[1], p[2] + r * cos((i / n) * PI * 2)];
          for (let i = 0; i < n; i++) face(plainM, q(r0, i), q(r1, i), q(r1, i + 1), q(r0, i + 1), flat, c);
        };
        let disc = (p, r) => {
          ring([p[0], p[1] - 0.004, p[2]], 0, r * 0.8, 0xffffff, 10);
          ring(p, r * 0.8, r * 1.15, 0xd9d5ca, 10);
        };
        let tube = (p, h, r, m, c, n = 18) => {
          let q = (i, y) => [p[0] + r * sin((i / n) * PI * 2), p[1] + y, p[2] + r * cos((i / n) * PI * 2)],
            k = new T.Color();
          for (let i = 0; i < n; i++)
            face(
              m,
              q(i, 0),
              q(i + 1, 0),
              q(i + 1, h),
              q(i, h),
              [
                [i / n, 0],
                [(i + 1) / n, 0],
                [(i + 1) / n, h / 3],
                [i / n, h / 3],
              ],
              k
                .set(c)
                .multiplyScalar(0.84 + 0.16 * sin((i / n) * PI * 2 + 0.8))
                .getHex(),
            );
        };
        // Lichtfleck oder Schatten: weicher Kreis
        let soft = (p, r, c, n = 14) => {
          let q = (a, i) => [p[0] + a * sin((i / n) * PI * 2), p[1], p[2] + a * cos((i / n) * PI * 2)];
          for (let i = 0; i < n; i++)
            face(
              softM,
              q(0, i),
              q(r, i),
              q(r, i + 1),
              q(r, i + 1),
              [
                [0.5, 0.02],
                [0, 1],
                [1, 1],
                [1, 1],
              ],
              c,
            );
        };
        let spot = (p, r) => soft(p, r, 0xfff4dc),
          shadowAt = (X, Z, r) => r && soft([X, floor + 0.013, Z], r, 0x2a241c);
        // Tafel quer zur Blickrichtung (ux,uz), von dort lesbar; flip für die Gegenseite
        let sheet = (p, ux, uz, b, h, m) => {
          let q = (i, j) => [p[0] - uz * i * b, p[1] + j * h, p[2] + ux * i * b];
          face(m, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ]);
        };
        // Hängeschild mit beiden Seiten und Gehäuse
        let hang = (p, ux, uz, b, front, back, h = b / 8) => {
          let at = (i, j, k) => [p[0] - uz * i * b + ux * k, p[1] + j * h, p[2] + ux * i * b + uz * k];
          sheet(at(0, 0, -0.045), ux, uz, b, h, signPic(front));
          sheet(at(0, 0, 0.045), -ux, -uz, b, h, signPic(back || front));
          for (let j of [-1, 1])
            face(
              plainM,
              at(-1, j, -0.045),
              at(1, j, -0.045),
              at(1, j, 0.045),
              at(-1, j, 0.045),
              flat,
              0x2a3034,
            );
          for (let i of [-1, 1])
            face(
              plainM,
              at(i, -1, -0.045),
              at(i, -1, 0.045),
              at(i, 1, 0.045),
              at(i, 1, -0.045),
              flat,
              0x2a3034,
            );
          for (let i of [-0.8, 0.8])
            post([at(i, 1, 0)[0], p[1] + h, at(i, 1, 0)[2]], 0.3 - h + 0.02, 0.012, 0x6a7276);
        };
        let inOther = (X, Z, y, me) => {
          for (let s of [...rooms, ...ways])
            if (s !== me) {
              let h = stripHeight(s, X, Z);
              if (h !== null && Math.abs(h - y) < 1) return true;
            }
          return false;
        };
        // Wand von a nach b, unten und oben je eine Höhe; Öffnungen zu anderen Räumen bleiben frei
        let wall = (X, Z, U, V, y, top, me, light) => {
          let l = hypot(U - X, V - Z),
            n = Math.max(1, Math.round(l / 0.25)),
            ux = (U - X) / l,
            uz = (V - Z) / l,
            from = -1,
            free = (i) => {
              let d = ((i + 0.5) * l) / n,
                a = X + ux * d,
                b = Z + uz * d;
              return [-0.25, 0.25].some(
                (q) =>
                  inOther(a - uz * q, b + ux * q, y(d), me) &&
                  (me.ring
                    ? !stripHeight(me, a - uz * q, b + ux * q)
                    : Math.abs(q) > 0 && stripHeight(me, a - uz * q, b + ux * q) === null),
              );
            };
          for (let i = 0; i <= n; i++) {
            let shut = i < n && !free(i);
            if (shut && from < 0) from = i;
            if (!shut && from >= 0) {
              for (let s = (from * l) / n, end = (i * l) / n; s < end - 0.01; s += 2) {
                let e = Math.min(end, s + 2),
                  P = (d, h) => [X + ux * d, h, Z + uz * d];
                face(
                  wallM,
                  P(s, y(s)),
                  P(e, y(e)),
                  P(e, top(e)),
                  P(s, top(s)),
                  [
                    [s / 2.4, y(s) / 2.4],
                    [e / 2.4, y(e) / 2.4],
                    [e / 2.4, top(e) / 2.4],
                    [s / 2.4, top(s) / 2.4],
                  ],
                  light,
                );
                let sx =
                    stripHeight(me, X + (ux * (s + e)) / 2 - uz * 0.3, Z + (uz * (s + e)) / 2 + ux * 0.3) ===
                    null
                      ? -1
                      : 1,
                  I = (d, h, q) => [X + ux * d - uz * q * sx, h, Z + uz * d + ux * q * sx],
                  soft = [
                    [0, 1],
                    [1, 1],
                    [1, 0],
                    [0, 0],
                  ].map(([a, b]) => [a, 1 - b]);
                face(
                  softM,
                  I(s, y(s) + 0.012, 0.01),
                  I(e, y(e) + 0.012, 0.01),
                  I(e, y(e) + 0.012, 0.75),
                  I(s, y(s) + 0.012, 0.75),
                  soft,
                  0x2a241c,
                );
                if (me.ring)
                  face(
                    softM,
                    I(s, top(s) - 0.01, 0.01),
                    I(e, top(e) - 0.01, 0.01),
                    I(e, top(e) - 0.01, 0.9),
                    I(s, top(s) - 0.01, 0.9),
                    soft,
                    0x2a241c,
                  );
              }
              from = -1;
            }
          }
        };
        for (let r of rooms) {
          let p = r.pts,
            y = r.h0,
            h = y + high;
          for (let t of T.ShapeUtils.triangulateShape(
            p.map(([a, b]) => new T.Vector2(a, b)),
            [],
          )) {
            let q = t.map((i) => p[i]),
              F = q.map(([a, b]) => [a, y, b]),
              R = q.map(([a, b]) => [a, h, b]),
              u = q.map(([a, b]) => [(a * 0.77 - b * 0.64) / 2.4, (a * 0.64 + b * 0.77) / 2.4]);
            face(floorM, F[0], F[1], F[2], F[2], [...u, u[2]]);
            face(
              roofM,
              R[0],
              R[1],
              R[2],
              R[2],
              [...u, u[2]].map(([a, b]) => [a * 1.3, b * 1.3]),
              0xf4f1ea,
            );
          }
          p.forEach(([a, b], i) => {
            let [d, e] = p[(i + 1) % p.length];
            wall(
              a,
              b,
              d,
              e,
              () => y,
              () => h,
              r,
              i % 2 ? 0xffffff : 0xefece6,
            );
          });
        }
        for (let s of ways) {
          let L = s.len,
            H = (d) => s.h0 + (s.h1 - s.h0) * Math.max(0, Math.min(1, d / L)),
            at = (d, q, y) => [s.x + s.ux * d - s.uz * q, y, s.z + s.uz * d + s.ux * q],
            w = s.half,
            light = (d) => (d > s.open ? 0xffffff : 0xe6e6e2),
            G = (d) => s.g + (s.h1 - s.g) * Math.max(0, Math.min(1, (d - s.open) / (L - s.open || 1)));
          let run = (q0, q1, kind) => {
            if (kind == 'ramp') {
              for (let d = -0.9; d < L; d += 3) {
                let e = Math.min(L, d + 3);
                face(
                  floorM,
                  at(d, q0, H(d) + 0.005),
                  at(d, q1, H(d) + 0.005),
                  at(e, q1, H(e) + 0.005),
                  at(e, q0, H(e) + 0.005),
                  [
                    [q0 / 2.4, d / 2.4],
                    [q1 / 2.4, d / 2.4],
                    [q1 / 2.4, e / 2.4],
                    [q0 / 2.4, e / 2.4],
                  ],
                  light(d),
                );
              }
              return;
            }
            let n = Math.max(3, Math.round((s.h1 - s.h0) / 0.165)),
              run = L / n,
              rise = (s.h1 - s.h0) / n,
              roll = kind == 'roll';
            for (let i = 0; i < n; i++) {
              let y = s.h0 + i * rise,
                a = at(i * run, q0, y),
                b = at(i * run, q1, y),
                l = light(i * run);
              face(
                plainM,
                a,
                b,
                at(i * run, q1, y + rise),
                at(i * run, q0, y + rise),
                flat,
                roll ? 0x3c4043 : 0x8f8b83,
              );
              face(
                plainM,
                at(i * run, q0, y + rise),
                at(i * run, q1, y + rise),
                at((i + 1) * run, q1, y + rise),
                at((i + 1) * run, q0, y + rise),
                flat,
                roll ? 0x565b5e : l == 0xffffff ? 0xc2bdb2 : 0xaeaaa1,
              );
              if (!roll)
                face(
                  plainM,
                  at(i * run, q0, y + rise + 0.006),
                  at(i * run, q1, y + rise + 0.006),
                  at(i * run + 0.05, q1, y + rise + 0.006),
                  at(i * run + 0.05, q0, y + rise + 0.006),
                  flat,
                  0x857f74,
                );
              if (!roll && (i == 0 || i == n - 1))
                face(
                  plainM,
                  at(i * run, q0, y + rise + 0.01),
                  at(i * run, q1, y + rise + 0.01),
                  at(i * run + 0.12, q1, y + rise + 0.01),
                  at(i * run + 0.12, q0, y + rise + 0.01),
                  flat,
                  0xf0ce3c,
                );
            }
            face(
              floorM,
              at(-0.9, q0, s.h0 + 0.004),
              at(-0.9, q1, s.h0 + 0.004),
              at(0, q1, s.h0 + 0.004),
              at(0, q0, s.h0 + 0.004),
              [
                [0, 0],
                [1, 0],
                [1, 0.4],
                [0, 0.4],
              ],
            );
          };
          if (s.kind == 'main') {
            run(-w, -0.9, 'steps');
            run(0.9, w, 'steps');
            run(-0.75, -0.06, 'roll');
            run(0.06, 0.75, 'roll');
            for (let q of [-0.83, 0, 0.83])
              for (let e of [-0.04, 0.04])
                face(
                  plainM,
                  at(0, q + e, H(0)),
                  at(L, q + e, H(L)),
                  at(L, q + e, H(L) + 0.95),
                  at(0, q + e, H(0) + 0.95),
                  flat,
                  0x8fa3a8,
                );
            for (let q of [-0.83, 0, 0.83])
              face(
                plainM,
                at(0, q - 0.07, H(0) + 0.95),
                at(0, q + 0.07, H(0) + 0.95),
                at(L, q + 0.07, H(L) + 0.95),
                at(L, q - 0.07, H(L) + 0.95),
                flat,
                0x1f2224,
              );
          } else run(-w, w, s.kind);
          // Seitenwände; im offenen Teil bis zum Boden, darüber Sockel, Glas und Handlauf
          for (let e of [-1, 1]) {
            let cutAt = Math.max(0, Math.min(L, s.top ? s.open : L)),
              A = at(0, e * w, 0),
              M = at(cutAt, e * w, 0),
              B = at(L, e * w, 0);
            if (cutAt > 0.1) wall(A[0], A[2], M[0], M[2], H, (d) => H(d) + high, s, 0xf4f1ea);
            if (s.top)
              wall(
                M[0],
                M[2],
                B[0],
                B[2],
                (d) => H(d + cutAt),
                (d) => Math.max(G(d + cutAt), H(d + cutAt)) + 0.12,
                s,
                0xffffff,
              );
            for (let d = 0; d < L - 0.1; d += 2) {
              let f = Math.min(L, d + 2),
                q = e * (w - 0.09);
              for (let h of [0.9, 0.65])
                face(
                  plainM,
                  at(d, q, H(d) + h),
                  at(f, q, H(f) + h),
                  at(f, q, H(f) + h + 0.05),
                  at(d, q, H(d) + h + 0.05),
                  flat,
                  0x9aa3a6,
                );
            }
            if (s.top) {
              let T0 = (d) => Math.max(G(d), H(d)),
                q = e * (w + 0.08);
              for (let d = s.open; d < L - 0.05; d += 1.5) {
                let f = Math.min(L, d + 1.5);
                for (let o of [-0.08, 0.08])
                  face(
                    wallM,
                    at(d, q + o, T0(d) - 0.5),
                    at(f, q + o, T0(f) - 0.5),
                    at(f, q + o, T0(f) + 0.14),
                    at(d, q + o, T0(d) + 0.14),
                    [
                      [0, 0],
                      [0.5, 0],
                      [0.5, 0.2],
                      [0, 0.2],
                    ],
                    0xdedad0,
                  );
                face(
                  plainM,
                  at(d, q - 0.08, T0(d) + 0.14),
                  at(d, q + 0.08, T0(d) + 0.14),
                  at(f, q + 0.08, T0(f) + 0.14),
                  at(f, q - 0.08, T0(f) + 0.14),
                  flat,
                  0xc4bfb3,
                );
                face(
                  glassM,
                  at(d + 0.04, q, T0(d) + 0.16),
                  at(f - 0.04, q, T0(f) + 0.16),
                  at(f - 0.04, q, T0(f) + 1),
                  at(d + 0.04, q, T0(d) + 1),
                  flat,
                );
                face(
                  plainM,
                  at(d, q - 0.035, T0(d) + 1.02),
                  at(d, q + 0.035, T0(d) + 1.02),
                  at(f, q + 0.035, T0(f) + 1.02),
                  at(f, q - 0.035, T0(f) + 1.02),
                  flat,
                  0xaab2b4,
                );
                for (let o of [-0.03, 0.03])
                  face(
                    plainM,
                    at(d, q + o, T0(d) + 0.98),
                    at(f, q + o, T0(f) + 0.98),
                    at(f, q + o, T0(f) + 1.02),
                    at(d, q + o, T0(d) + 1.02),
                    flat,
                    0x7d868a,
                  );
                post(at(d + 0.02, q, T0(d)), 1, 0.022, 0x8c9598);
              }
            }
          }
          // Decke des gedeckten Teils und Stirnwand über der Öffnung
          for (let d = -0.9; d < s.open; d += 2) {
            let e = Math.min(s.open, d + 2);
            for (let q of [0]) disc(at((d + e) / 2, q, H((d + e) / 2) + high - 0.015), 0.13);
            face(
              roofM,
              at(d, -w, H(d) + high),
              at(d, w, H(d) + high),
              at(e, w, H(e) + high),
              at(e, -w, H(e) + high),
              [
                [0, d / 3],
                [w / 1.5, d / 3],
                [w / 1.5, e / 3],
                [0, e / 3],
              ],
              0xf4f1ea,
            );
          }
          if (s.top) {
            let y = H(s.open) + high,
              t = G(s.open) + 0.14,
              uv = [
                [0, 0],
                [w, 0],
                [w, 0.4],
                [0, 0.4],
              ];
            for (let q of [0, -0.16])
              face(
                wallM,
                at(s.open + q, -w - 0.16, q ? t - 0.7 : y),
                at(s.open + q, w + 0.16, q ? t - 0.7 : y),
                at(s.open + q, w + 0.16, t),
                at(s.open + q, -w - 0.16, t),
                uv,
                0xdedad0,
              );
            face(
              plainM,
              at(s.open, -w - 0.16, t),
              at(s.open, w + 0.16, t),
              at(s.open - 0.16, w + 0.16, t),
              at(s.open - 0.16, -w - 0.16, t),
              flat,
              0xc4bfb3,
            );
            face(
              glassM,
              at(s.open - 0.08, -w, t),
              at(s.open - 0.08, w, t),
              at(s.open - 0.08, w, t + 0.88),
              at(s.open - 0.08, -w, t + 0.88),
              flat,
            );
            for (let q = -w; q <= w + 0.01; q += w / Math.round(w / 1.2))
              post(at(s.open - 0.08, q, t), 0.88, 0.022, 0x8c9598);
            face(
              plainM,
              at(s.open - 0.12, -w, t + 0.88),
              at(s.open - 0.12, w, t + 0.88),
              at(s.open - 0.04, w, t + 0.88),
              at(s.open - 0.04, -w, t + 0.88),
              flat,
              0xaab2b4,
            );
          }
          if (s.sign) {
            hang(at(-0.45, 0, s.h0 + high - 0.27), s.ux, s.uz, Math.min(1.5, w), s.sign, o.back);
            // Oben an der Öffnung, für alle die von draussen kommen
            if (s.top) {
              let y = G(s.open) + 0.64,
                q = s.open + 0.0,
                b = Math.min(1.5, w - 0.1),
                h = b / 8;
              sheet(at(q, 0, y), -s.ux, -s.uz, b, h, signPic('↓  ' + o.back));
            }
          }
        }
        // Ladenfronten [x1,z1,x2,z2,Name]: Schaufenster mit Pfosten, Sockel und beleuchtetem Schild
        for (let [X, Z, U, V, shop] of o.shops) {
          let i = FRONTS.findIndex((f) => f[0] == shop),
            l = hypot(U - X, V - Z),
            nx = (V - Z) / l,
            nz = -(U - X) / l;
          if (i < 0) continue;
          if (!rooms.some((r) => stripHeight(r, (X + U) / 2 + nx * 0.4, (Z + V) / 2 + nz * 0.4) !== null)) {
            nx = -nx;
            nz = -nz;
          }
          if ((U - X) * nz - (V - Z) * nx < 0) [X, Z, U, V] = [U, V, X, Z];
          let ux = (U - X) / l,
            uz = (V - Z) / l,
            at = (d, q, y) => [X + ux * d + nx * q, floor + y, Z + uz * d + nz * q],
            u = (i % 2) * 0.5,
            v = 1 - (i >> 1) * 0.25,
            cell = (d0, d1, t0, t1) => [
              [u + 0.5 * d0, v - 0.25 * t1],
              [u + 0.5 * d1, v - 0.25 * t1],
              [u + 0.5 * d1, v - 0.25 * t0],
              [u + 0.5 * d0, v - 0.25 * t0],
            ],
            bar = (d, w, y0, y1, q, c) => {
              for (let e of [-w / 2, w / 2])
                face(
                  plainM,
                  at(d + e, 0.02, y0),
                  at(d + e, q, y0),
                  at(d + e, q, y1),
                  at(d + e, 0.02, y1),
                  flat,
                  0x2b3033,
                );
              face(
                plainM,
                at(d - w / 2, q, y0),
                at(d + w / 2, q, y0),
                at(d + w / 2, q, y1),
                at(d - w / 2, q, y1),
                flat,
                c,
              );
            },
            H = high;
          if (shop == 'Plakat') {
            let w = Math.min(l, 4.2),
              a = (l - w) / 2;
            face(
              pics,
              at(a, 0.05, 0.45),
              at(a + w, 0.05, 0.45),
              at(a + w, 0.05, 2.15),
              at(a, 0.05, 2.15),
              cell(0, 1, 0, 1),
            );
            continue;
          }
          face(
            pics,
            at(0, 0.04, 0.1),
            at(l, 0.04, 0.1),
            at(l, 0.04, H - 0.5),
            at(0, 0.04, H - 0.5),
            cell(0, 1, 0.18, 1),
          );
          // Schildband steht vor, darunter warmes Licht auf dem Boden
          face(
            pics,
            at(0, 0.3, H - 0.52),
            at(l, 0.3, H - 0.52),
            at(l, 0.3, H - 0.1),
            at(0, 0.3, H - 0.1),
            cell(0, 1, 0, 0.178),
          );
          face(
            plainM,
            at(0, 0.02, H - 0.52),
            at(l, 0.02, H - 0.52),
            at(l, 0.3, H - 0.52),
            at(0, 0.3, H - 0.52),
            flat,
            0xfff3d8,
          );
          face(
            plainM,
            at(0, 0.02, H - 0.1),
            at(l, 0.02, H - 0.1),
            at(l, 0.3, H - 0.1),
            at(0, 0.3, H - 0.1),
            flat,
            0xffffff,
          );
          for (let d of [0, l])
            face(
              plainM,
              at(d, 0.02, H - 0.52),
              at(d, 0.3, H - 0.52),
              at(d, 0.3, H - 0.1),
              at(d, 0.02, H - 0.1),
              flat,
              0x3a4043,
            );
          bar(l / 2, l, 0, 0.12, 0.12, 0x3a4043);
          let n = Math.max(2, Math.round(l / 1.25));
          for (let j = 0; j <= n; j++)
            bar(
              Math.max(0.04, Math.min(l - 0.04, (j * l) / n)),
              j % n ? 0.05 : 0.09,
              0.1,
              H - 0.5,
              0.11,
              0x4b5255,
            );
          let door = Math.floor(n / 2);
          for (let e of [-0.12, 0.12]) bar((door * l) / n + e, 0.03, 0.85, 1.35, 0.17, 0xc9ced0);
          face(
            softM,
            at(0, 0.1, 0.016),
            at(l, 0.1, 0.016),
            at(l, 2.2, 0.016),
            at(0, 2.2, 0.016),
            [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1],
            ],
            0xffe3ae,
          );
        }
        // Leitlinien: je drei weisse Rippen, Felder an den Abzweigungen
        for (let p of o.line)
          for (let i = 1; i < p.length; i++) {
            let [X, Z] = p[i - 1],
              [U, V] = p[i],
              l = hypot(U - X, V - Z),
              ux = (U - X) / l,
              uz = (V - Z) / l,
              at = (d, q) => [X + ux * d - uz * q, floor + 0.014, Z + uz * d + ux * q];
            for (let q of [-0.16, -0.08, 0, 0.08, 0.16])
              face(plainM, at(0, q - 0.02), at(0, q + 0.02), at(l, q + 0.02), at(l, q - 0.02), flat, LINE);
            for (let e of [0, l])
              for (let a = -0.4; a < 0.41; a += 0.16)
                for (let b = -0.4; b < 0.41; b += 0.16)
                  face(
                    plainM,
                    at(e + a - 0.05, b - 0.05),
                    at(e + a + 0.05, b - 0.05),
                    at(e + a + 0.05, b + 0.05),
                    at(e + a - 0.05, b + 0.05),
                    flat,
                    LINE,
                  );
          }
        // Runde Deckenleuchten mit Lichtfleck am Boden, Betonträger quer
        for (let r of rooms) {
          let X = r.pts.map((p) => p[0]),
            Z = r.pts.map((p) => p[1]),
            [lx, lz] = [0.764, 0.645];
          for (let a = -60; a < 60; a++)
            for (let b = -60; b < 60; b++) {
              let U = (Math.min(...X) + Math.max(...X)) / 2 + (a * lx - b * lz) * 2.7,
                V = (Math.min(...Z) + Math.max(...Z)) / 2 + (a * lz + b * lx) * 2.7;
              if (
                [
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1],
                ].every(([p, q]) => stripHeight(r, U + p * 0.7, V + q * 0.7) !== null)
              ) {
                disc([U, r.h0 + high - 0.02, V], 0.15);
                spot([U, r.h0 + 0.011, V], 1.7);
              }
            }
        }
        for (let [X, Z, U, V] of o.beams || []) {
          let l = hypot(U - X, V - Z),
            ux = (U - X) / l,
            uz = (V - Z) / l,
            at = (d, q, y) => [X + ux * d - uz * q, floor + y, Z + uz * d + ux * q];
          for (let q of [-0.25, 0.25])
            face(
              roofM,
              at(0, q, high - 0.2),
              at(l, q, high - 0.2),
              at(l, q, high),
              at(0, q, high),
              [
                [0, 0],
                [l / 3, 0],
                [l / 3, 0.07],
                [0, 0.07],
              ],
              0xe2ddd2,
            );
          face(
            roofM,
            at(0, -0.25, high - 0.2),
            at(l, -0.25, high - 0.2),
            at(l, 0.25, high - 0.2),
            at(0, 0.25, high - 0.2),
            [
              [0, 0],
              [l / 3, 0],
              [l / 3, 0.17],
              [0, 0.17],
            ],
            0xcfcabf,
          );
        }
        // Einrichtung [x, z, Art, Winkel, Text]: turn ist die Blickrichtung des Gegenstands
        for (let [X, Z, kind, turn = 0, text] of o.things || []) {
          let fx = sin(turn),
            fz = -cos(turn),
            at = (q, y, d) => [X - fz * q + fx * d, floor + y, Z + fx * q + fz * d],
            b = (q, y, d, w, h, t, c) => {
              let P = (i, j, k) => at(q + (i * w) / 2, y + j * h, d + (k * t) / 2),
                k = new T.Color();
              for (let [f, a] of [
                [
                  0.97,
                  [
                    [-1, 0, 1],
                    [1, 0, 1],
                    [1, 1, 1],
                    [-1, 1, 1],
                  ],
                ],
                [
                  0.8,
                  [
                    [-1, 0, -1],
                    [1, 0, -1],
                    [1, 1, -1],
                    [-1, 1, -1],
                  ],
                ],
                [
                  0.86,
                  [
                    [1, 0, -1],
                    [1, 0, 1],
                    [1, 1, 1],
                    [1, 1, -1],
                  ],
                ],
                [
                  0.86,
                  [
                    [-1, 0, -1],
                    [-1, 0, 1],
                    [-1, 1, 1],
                    [-1, 1, -1],
                  ],
                ],
                [
                  1,
                  [
                    [-1, 1, -1],
                    [1, 1, -1],
                    [1, 1, 1],
                    [-1, 1, 1],
                  ],
                ],
                [
                  0.55,
                  [
                    [-1, 0, -1],
                    [1, 0, -1],
                    [1, 0, 1],
                    [-1, 0, 1],
                  ],
                ],
              ])
                face(plainM, ...a.map((e) => P(...e)), flat, k.set(c).multiplyScalar(f).getHex());
            };
          if (kind != 'sign' && kind != 'clock' && kind != 'exit')
            shadowAt(
              X,
              Z,
              kind == 'seat'
                ? 1.7
                : kind == 'column'
                  ? 0.75
                  : kind == 'table'
                    ? 1
                    : kind == 'locker'
                      ? 0
                      : 0.95,
            );
          if (kind == 'column') {
            tube(at(0, 0, 0), high, 0.32, roofM, 0xffffff);
            tube(at(0, 0, 0), 0.09, 0.345, plainM, 0x6e6b64);
          }
          if (kind == 'seat') {
            tube(at(0, 0, 0), 0.42, 1.05, plainM, 0x6b4a30);
            tube(at(0, 0.42, 0), 0.05, 1.12, plainM, 0xb88a5a);
            ring(at(0, 0.47, 0), 0.34, 1.12, 0xc69a68);
          }
          if (kind == 'ticket') {
            for (let q of [-0.46, 0.46]) {
              b(q, 0, 0, 0.82, 1.85, 0.7, 0xc9202b);
              b(q, 1.18, 0.36, 0.56, 0.4, 0.03, 0x15202b);
              b(q, 1.22, 0.385, 0.48, 0.32, 0.01, 0x7fb2dc);
              b(q - 0.12, 0.78, 0.36, 0.26, 0.26, 0.03, 0x2c3236);
              b(q + 0.22, 0.82, 0.36, 0.14, 0.2, 0.03, 0xe8eaea);
              b(q, 0.3, 0.36, 0.5, 0.22, 0.03, 0x2c3236);
              b(q, 1.66, 0.36, 0.7, 0.13, 0.02, 0xffffff);
            }
          }
          if (kind == 'bin') {
            for (let [q, c] of [
              [-0.42, 0x2c62a8],
              [0, 0x3b8f58],
              [0.42, 0x50565a],
            ]) {
              b(q, 0, 0, 0.38, 0.98, 0.42, 0xa9afb1);
              b(q, 0.98, 0, 0.38, 0.06, 0.42, c);
              b(q, 0.72, 0.215, 0.26, 0.12, 0.01, 0x1f2325);
              b(q, 0.42, 0.215, 0.26, 0.2, 0.01, c);
            }
          }
          if (kind == 'board') {
            for (let q of [-1.15, 1.15]) b(q, 0, 0, 0.07, 2.05, 0.07, 0x50585c);
            b(0, 0.82, 0, 2.4, 1.24, 0.1, 0x2a3034);
            for (let e of [1, -1])
              sheet(at(0, 1.44, e * 0.06), -fx * e, -fz * e, 1.14, 0.57, signPic('Abfahrt'));
          }
          if (kind == 'info') {
            b(0, 0, 0, 0.42, 1.75, 0.3, 0xd0212b);
            b(0, 1.15, 0.16, 0.3, 0.32, 0.02, 0xffffff);
            b(0, 0.8, 0.16, 0.12, 0.12, 0.03, 0x23282b);
          }
          if (kind == 'locker') {
            b(0, 0, 0, 4.6, 2, 0.55, 0x8b959b);
            for (let i = 0; i < 9; i++)
              for (let j = 0; j < 4; j++) {
                b(
                  -2.05 + i * 0.512,
                  0.12 + j * 0.47,
                  0.285,
                  0.47,
                  0.43,
                  0.02,
                  (i * 3 + j) % 7 == 2 ? 0xe0a92f : 0xdfe3e3,
                );
                b(-1.9 + i * 0.512, 0.3 + j * 0.47, 0.3, 0.04, 0.08, 0.02, 0x33393c);
              }
          }
          if (kind == 'plant') {
            tube(at(0, 0, 0), 0.6, 0.38, plainM, 0x55504a);
            for (let i = 0; i < 46; i++) {
              let r = i * 2.4,
                t = 0.1 + (i % 7) * 0.07,
                y = 0.6 + (i % 9) * 0.12,
                p = at(sin(r) * t, y, cos(r) * t),
                q = at(sin(r) * (t + 0.28), y + 0.22, cos(r) * (t + 0.28)),
                e = at(sin(r + 0.5) * (t + 0.2), y + 0.06, cos(r + 0.5) * (t + 0.2));
              face(plainM, p, e, q, q, flat, [0x3f6b35, 0x527f40, 0x2f5530][i % 3]);
            }
          }
          if (kind == 'table') {
            tube(at(0, 0, 0), 0.73, 0.035, plainM, 0x2d3235);
            tube(at(0, 0.73, 0), 0.035, 0.36, plainM, 0xb98a5b);
            ring(at(0, 0.766, 0), 0, 0.36, 0xcda06d);
            b(0.1, 0.766, 0.05, 0.07, 0.1, 0.07, 0xffffff);
            for (let e of [-1, 1]) {
              b(e * 0.62, 0.43, 0, 0.38, 0.04, 0.38, 0x7a5236);
              b(e * 0.8, 0.47, 0, 0.03, 0.42, 0.38, 0x7a5236);
              for (let i of [-0.15, 0.15])
                for (let j of [-0.15, 0.15]) b(e * 0.62 + i, 0, j, 0.03, 0.43, 0.03, 0x2d3235);
            }
          }
          if (kind == 'sign') hang(at(0, high - 0.3, 0), -fx, -fz, 1.5, ...text.split('#'));
          if (kind == 'exit') hang(at(0, high - 0.22, 0), -fx, -fz, 0.72, ...text.split('#'));
          if (kind == 'clock') {
            for (let e of [-1, 1])
              sheet(at(0, high - 0.42, e * 0.07), -fx * e, -fz * e, 0.34, 0.34, signPic('Uhr'), true);
            b(0, high - 0.08, 0, 0.05, 0.08, 0.05, 0x3c4043);
          }
        }
        for (let [m, [p, u, k]] of sets) {
          let g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
          g.setAttribute('color', new T.Float32BufferAttribute(k, 3));
          let b = mesh(g, m, 0, 0, 0, group);
          b.castShadow = b.receiveShadow = false;
        }
      }
      landmark(o.tile, (t, group) => {
        let g = new T.Group();
        group.add(g);
        draw(g);
      });
    };
  })();
  // Bahnhof St. Gallen: Rathausunterführung im Osten und die Unterführung zu Lokremise und Fachhochschule im Westen
  underpass({
    name: 'Rathausunterführung',
    tile: '-2,2',
    floor: -3.5,
    high: 2.5,
    rooms: [
      [
        [
          [-574.9, 51.6],
          [-559.6, 64.6],
          [-541.7, 80.2],
          [-540.9, 79.3],
          [-536.2, 82.9],
          [-535.3, 83.8],
          [-535.9, 85.3],
          [-525.1, 94.4],
          [-524.1, 93.7],
          [-514.3, 103.6],
          [-515.2, 106],
          [-521.4, 113.2],
          [-523.4, 114.4],
          [-530.8, 108.1],
          [-532.6, 108.1],
          [-533.5, 107.3],
          [-534.9, 106.3],
          [-533.5, 104.4],
          [-542.2, 96.9],
          [-549.4, 105],
          [-555.9, 107.8],
          [-562.4, 115.3],
          [-563.4, 114.5],
          [-564.4, 113.7],
          [-557.3, 105.7],
          [-552.9, 104.2],
          [-545.6, 95.8],
          [-546.6, 95],
          [-547.5, 94.2],
          [-546.4, 91.9],
          [-555.1, 84.3],
          [-564.8, 95],
          [-565.7, 94.1],
          [-566.6, 93.3],
          [-556.8, 81.4],
          [-564.7, 75],
          [-565.8, 75.4],
          [-567.4, 74],
          [-568.7, 72.8],
          [-566.7, 68.5],
          [-579.4, 57.8],
          [-580, 55.3],
          [-578.3, 54],
          [-576.5, 52.8],
        ],
      ],
      [
        [
          [-581.9, 46.9],
          [-586.4, 50.4],
          [-587.8, 48.6],
          [-583.3, 45.1],
        ],
        -1.15,
      ],
    ],
    ways: [
      [-578.3, 54, -583, 47.9, 2.5, -3.5, -1.15, 7.7, 1.5, 'steps', '↑  Rosenberg'],
      [-585.4, 49.6, -580.7, 55.7, 2.5, -1.15, 1.35, 0.39, 1.71, 'steps', '↑  Gleise 1–6'],
      [-567.4, 74, -597.9, 108.9, 2.6, -3.5, 0.24, 18.1, 0.8, 'ramp', '↑  Gleis 6'],
      [-565.7, 94.1, -586.5, 118.5, 2.6, -3.5, 0.2, 7.4, 0.18, 'ramp', '↑  Gleis 4/5'],
      [-563.4, 114.5, -581.8, 136, 2.6, -3.5, 0.17, 6.8, 0.2, 'ramp', '↑  Gleis 2/3'],
      [-533.5, 107.3, -550.8, 127.5, 2.6, -3.5, -0.03, 1.6, -0.46, 'ramp', '↑  Gleis 1'],
      [-546.6, 95, -553.8, 103.4, 2.5, -3.5, 0.18, 2.66, 0.2, 'steps', '↑  Gleis 2/3'],
      [-536.2, 82.9, -529.2, 74.6, 2.6, -3.5, 0, 0.65, -0.49, 'steps', '↑  Gleis 2/3'],
      [-518.3, 109.6, -510.9, 115.9, 9.4, -3.5, -0.55, 0.58, -0.47, 'main', '↑  Bahnhofplatz'],
    ],
    back: 'Gleise 1–7|Rathaus',
    beams: [
      [-545.3, 76.8, -553, 87],
      [-527.5, 92.1, -536.3, 102.1],
      [-561.5, 63, -568, 70.5],
    ],
    things: [
      [-537.6, 92.6, 'column'],
      [-533.1, 96.6, 'column'],
      [-528.6, 100.6, 'column'],
      [-542.2, 88.6, 'column'],
      [-530.9, 98.6, 'clock', -0.87],
      [-537.6, 92.6, 'seat'],
      [-531, 92.5, 'sign', 2.27, '←  Gleise 2/3|Bahnhofplatz  ↑#↑  Rosenberg|Gleise 1–7'],
      [-551, 79, 'sign', 2.27, '↑  Bahnhofplatz|Gleise 1–7#↑  Rosenberg|Gleis 6  ←'],
      [-566, 65, 'sign', 2.27, '↑  Bahnhofplatz|Gleise 1–7#↑  Rosenberg|'],
      [-526.8, 107.8, 'ticket', 0.7],
      [-522, 100.2, 'board', 0.7],
      [-518.8, 103.6, 'plant'],
      [-545, 84.4, 'bin', 2.27],
      [-519.9, 100.2, 'table', 0.4],
      [-523.3, 96.9, 'table', 1.2],
      [-568.3, 57.8, 'info', -2.43],
      [-556.5, 69.5, 'locker', 3.84],
      [-520.9, 106.4, 'exit', 2.27, '↑  Gleise 1–7#!Ausgang  ↑'],
      [-575.9, 56, 'exit', -0.87, '↑  Gleise 1–7#!Ausgang  ↑'],
    ],
    shops: [
      [-535.9, 85.3, -530.7, 89.7, 'Brezelkönig'],
      [-530.5, 89.85, -525.1, 94.4, 'Plakat'],
      [-523.9, 93.9, -518.9, 98.95, 'Starbucks'],
      [-533.7, 104.25, -537.8, 100.7, 'Drinks of the world'],
      [-538, 100.55, -542.1, 97, 'Schwyter'],
      [-546.5, 91.8, -550.7, 88.15, 'Dunkin’'],
      [-550.9, 88, -555, 84.4, 'k kiosk'],
      [-556.9, 81.3, -562, 77.2, 'Acento Argentino'],
      [-556, 67.7, -550.6, 72.4, 'Plakat'],
      [-572, 64.1, -567.3, 68, 'Plakat'],
    ],
    line: [
      [
        [-577.6, 55],
        [-551, 77.5],
        [-520.3, 107.3],
      ],
    ],
  });
  underpass({
    name: 'Bahnhofunterführung West',
    tile: '-2,2',
    floor: -3.05,
    high: 2.4,
    rooms: [
      [
        [
          [-706.9, 199.9],
          [-705, 201.4],
          [-702.7, 203.2],
          [-687.3, 186.6],
          [-676.6, 183.2],
          [-668.2, 190.4],
          [-656.5, 200.5],
          [-647.9, 207.9],
          [-650.5, 211.1],
          [-650.6, 214.6],
          [-649.9, 215.3],
          [-649, 216],
          [-645.7, 215.2],
          [-642.9, 212.3],
          [-636.4, 217.7],
          [-639.3, 222],
          [-634.2, 226.4],
          [-625, 218.2],
          [-624.7, 217.6],
          [-626.2, 216.3],
          [-639.3, 204.9],
          [-640.3, 204.1],
          [-641.3, 203.2],
          [-650.3, 195.4],
          [-651.4, 194.4],
          [-652.4, 193.5],
          [-661.4, 184.8],
          [-662.4, 183.9],
          [-663.4, 183],
          [-671.4, 177.1],
          [-673.4, 170.2],
          [-667, 166.5],
          [-675.4, 152.6],
          [-683.3, 154.4],
          [-677.5, 164],
          [-682.1, 166.3],
          [-685.1, 167.8],
          [-681.6, 174.9],
        ],
      ],
    ],
    ways: [
      [-683.6, 167.1, -688.9, 156.5, 2.8, -3.05, 1.59, 1.66, 0.27, 'steps', '↑  Lokremise'],
      [-662.4, 183.9, -656.3, 176.9, 2.6, -3.05, 0.11, 1.3, 0.12, 'steps', '↑  Gleis 6/7'],
      [-651.4, 194.4, -645.8, 187.8, 2.6, -3.05, 0.17, 1.3, 0.16, 'steps', '↑  Gleis 4/5'],
      [-640.3, 204.1, -634.7, 197.4, 2.6, -3.05, 0.16, 1.31, 0.16, 'steps', '↑  Gleis 2/3'],
      [-626.2, 216.3, -621.2, 210.5, 2.6, -3.05, -0.36, 0, -0.34, 'steps', '↑  Bahnhofplatz'],
      [-649.9, 215.3, -654.8, 220.8, 2.6, -3.05, 0.15, 1.1, 0.16, 'steps', '↑  Gleis 2/3'],
      [-705, 201.4, -724.7, 224.3, 2.8, -3.05, -0.2, 0, -2, 'ramp', '↑  Velos'],
    ],
    cuts: [[-701, 197, -705, 201.5, 5.2]],
    back: 'Gleise 1–7',
    beams: [
      [-669.9, 178.7, -675.4, 184.2],
      [-648.3, 197, -654.2, 202.5],
    ],
    things: [
      [-635.5, 213.2, 'sign', 2.27, '↑  Bahnhofplatz|Gleise 1#↑  Lokremise|Gleise 2–7'],
      [-661, 192.3, 'sign', 2.27, '↑  Bahnhofplatz|Gleise 1–5#↑  Lokremise|Velos'],
      [-640.2, 209.9, 'clock', 2.27],
      [-636.5, 219.8, 'ticket', 0.7],
      [-647.5, 213.6, 'bin', 0.1],
      [-677, 176, 'info', 2.9],
      [-690, 183.5, 'board', -0.87],
    ],
    shops: [
      [-660.2, 197.3, -655.2, 201.6, 'Plakat'],
      [-667.4, 191.1, -662.4, 195.4, 'Plakat'],
      [-636.2, 207.6, -630.6, 212.4, 'Plakat'],
    ],
    line: [
      [
        [-682.5, 167.5],
        [-676.5, 179.8],
        [-632, 216.2],
      ],
      [
        [-676.5, 179.8],
        [-704, 200.5],
      ],
    ],
  });
}
