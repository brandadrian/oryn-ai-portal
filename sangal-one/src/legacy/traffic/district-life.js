// SANGAL ONE · Leben in den Quartieren: Verkehr und Passanten folgen der Spielfigur aus der Altstadt hinaus, dazu Laternen und parkierte Autos
// Der Verkehr fährt mit driveTraffic (traffic.js). Hier entsteht nur das Strassennetz dazu, aus den Strassen der geladenen Kacheln rund um die Spielfigur
// Abstand zum nächsten Haus, Baum oder Pfosten ausserhalb der Altstadt, höchstens 3 m
import * as T from 'three';
import { game } from '../core/state.js';
import {
  districts,
  inCore,
  inRing,
  tileDistance,
  tileHeight,
  tileKey,
  tilesAround,
} from '../city/districts.js';
import { PI, R, atan2, cos, hypot, sin } from '../core/renderer.js';
import { DETAIL } from '../core/quality/levels.js';
import { ROAD_STYLE, SIDEWALK } from '../city/district-build.js';
import {
  NET_EDGE,
  RING,
  enterTraffic,
  gapAt,
  makeSeg,
  releaseTraffic,
  resample,
  seen,
  segs,
  smoothPath,
} from './traffic.js';
import { busLines } from './bus-rides.js';
import { CAR_PAINTS, VEHICLES, carBody, fleet, ownCar, paintwork } from './vehicles.js';
import { deckTop } from '../city/decks.js';
import { cityTime } from '../core/loop.js';
import { people } from '../people/people.js';
import { slat } from '../core/parts.js';
import { dice } from '../city/facades.js';
import { onRails } from './railway.js';

export let districtLife, lifeNet;
export function districtGap(X, Z) {
  let best = 3,
    keys = new Set();
  for (let i of [-3, 3]) for (let j of [-3, 3]) keys.add(tileKey(X + i, Z + j));
  for (let key of keys) {
    let t = districts.tiles.get(key);
    if (!t?.ground) {
      if (key == tileKey(X, Z)) return 0;
      continue;
    }
    for (let b of t.solids) {
      if (X < b[0] - best || X > b[1] + best || Z < b[2] - best || Z > b[3] + best) continue;
      let r = b[4];
      if (inRing(r, X, Z)) return 0;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
        best = Math.min(best, lineGap(r[j], r[j + 1], r[i], r[i + 1], X, Z));
    }
    for (let [u, w, k] of t.trunks)
      if (Math.abs(u - X) < best + k && Math.abs(w - Z) < best + k)
        best = Math.min(best, hypot(u - X, w - Z) - k);
    if (best <= 0) return 0;
  }
  return best;
}
export function lineGap(a, b, c, d, X, Z) {
  let u = c - a,
    w = d - b,
    k = Math.max(0, Math.min(1, ((X - a) * u + (Z - b) * w) / (u * u + w * w || 1)));
  return hypot(a + u * k - X, b + w * k - Z);
}
export function setup() {
  {
    const DRIVABLE = {
        primary: 9,
        secondary: 9,
        tertiary: 9,
        unclassified: 7.5,
        residential: 7.5,
        primary_link: 7.5,
        secondary_link: 7.5,
        tertiary_link: 7.5,
      },
      MAJOR = new Set(['primary', 'secondary', 'tertiary']);
    const NET = 250,
      CROWD = DETAIL.crowd,
      LIGHTS = DETAIL.lights;
    const width = (kind) => (ROAD_STYLE[kind.replace('_link', '')] || [3])[0],
      turned = (e, f) => Math.abs(atan2(sin(f - e), cos(f - e))),
      heading = (p, q) => atan2(q[0] - p[0], -(q[1] - p[1]));
    const coreSegs = [...segs],
      coreRing = [...RING];
    // Ab hier gilt die Spielfigur als draussen; am Rand der Altstadt sind beide Netze in Betrieb
    const leaving = () => game.x < -285 || game.x > 165 || game.z < -355 || game.z > 194,
      far = () => game.x < -345 - 170 || game.x > 225 + 170 || game.z < -415 - 170 || game.z > 254 + 170;
    const inNet = (p) => p[0] > NET_EDGE[0] && p[0] < NET_EDGE[1] && p[1] > NET_EDGE[2] && p[1] < NET_EDGE[3];

    // ---- Strassennetz ----
    // Strassen, auf denen eine Buslinie fährt: dort dürfen Busse auch durch Quartierstrassen und Begegnungszonen
    let busCells = null;
    function onBusLine(X, Z) {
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
    }
    let net = null,
      building = null,
      links = [];
    function bendOf(p) {
      let out = new Float32Array(p.length);
      for (let i = 0; i < p.length; i++) {
        let a = Math.max(0, i - 2),
          b = Math.min(p.length - 1, i + 2);
        if (i - a < 1 || b - i < 1) continue;
        out[i] =
          turned(heading(p[a], p[i]), heading(p[i], p[b])) /
          (hypot(p[b][0] - p[a][0], p[b][1] - p[a][1]) / 2 || 1);
      }
      return out;
    }
    // Welche Fahrzeuge passen durch? Lange Wagen scheren in Kurven aus
    function fitting(p, major, deck) {
      let gap = p.map((q) => (deck ? 3 : gapAt(q[0], q[1]))),
        bend = bendOf(p),
        ok = 0;
      for (let t of [VEHICLES.klein, VEHICLES.van, VEHICLES.bus])
        if (
          (t.bit != 4 || major) &&
          gap.every(
            (g, i) =>
              g > t.hw + 0.06 + Math.min(0.5, (bend[i] * t.wb * t.wb) / 8) && (t.bit != 4 || bend[i] < 0.2),
          )
        )
          ok |= t.bit;
      return ok;
    }
    // Arbeitet in kleinen Schritten, damit kein Bild stockt
    function* makeNet(cx, cz) {
      // Punkte benachbarter Kacheln zusammenlegen
      let nodes = [],
        cells = new Map(),
        edges = new Map();
      let nodeAt = (X, Z) => {
        let i = Math.round(X * 2),
          j = Math.round(Z * 2);
        for (let a = -1; a < 2; a++)
          for (let b = -1; b < 2; b++)
            for (let n of cells.get(i + a + ',' + (j + b)) || [])
              if (hypot(n.x - X, n.z - Z) < 0.08) return n;
        let n = { x: X, z: Z, id: nodes.length, e: [], rim: false, core: inNet([X, Z]) },
          k = i + ',' + j;
        nodes.push(n);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(n);
        return n;
      };
      for (let key of tilesAround(cx, cz, NET)) {
        let t = districts.tiles.get(key);
        if (!t?.ground) continue;
        for (let [, kind, bridge, one, p] of t.roads) {
          if (!DRIVABLE[kind] && kind != 'living_street') continue;
          for (let i = 2; i < p.length; i += 2) {
            let A = nodeAt(t.cx + p[i - 2] / 100, t.cz + p[i - 1] / 100),
              B = nodeAt(t.cx + p[i] / 100, t.cz + p[i + 1] / 100);
            if (A === B || (A.core && B.core)) continue;
            let mx = (A.x + B.x) / 2,
              mz = (A.z + B.z) / 2;
            if (hypot(mx - cx, mz - cz) > NET) {
              A.rim = B.rim = true;
              continue;
            }
            let bus = [0.15, 0.5, 0.85].every((k) => onBusLine(A.x + (B.x - A.x) * k, A.z + (B.z - A.z) * k));
            if (!bus && !DRIVABLE[kind]) continue;
            let deck = !!bridge && (deckTop(mx, mz) ?? -1e9) - game.ground(mx, mz) > 1;
            let k = Math.min(A.id, B.id) + '-' + Math.max(A.id, B.id);
            if (edges.has(k)) continue;
            let e = { a: A, b: B, kind, one, deck, bus, w: width(kind) / 2 };
            edges.set(k, e);
            A.e.push(e);
            B.e.push(e);
          }
        }
        yield;
      }
      // Strassenstücke von Kreuzung zu Kreuzung
      let passes = (n) => {
          if (n.e.length != 2 || n.core || n.rim) return false;
          let [p, q] = n.e;
          return p.deck == q.deck && ((!p.one && !q.one) || (p.one && q.one && (p.a === n) != (q.a === n)));
        },
        chains = [],
        used = new Set();
      for (let n of nodes)
        if (!passes(n))
          for (let e of n.e) {
            if (used.has(e) || (e.one && e.a !== n)) continue;
            let at = n,
              p = [[n.x, n.z]],
              c = { one: e.one, deck: e.deck, lim: 9, major: true, w: 9, from: n, edges: [] };
            for (;;) {
              used.add(e);
              c.edges.push(e);
              at = e.a === at ? e.b : e.a;
              p.push([at.x, at.z]);
              c.lim = Math.min(c.lim, DRIVABLE[e.kind] || 6);
              if (!DRIVABLE[e.kind]) c.busOnly = true;
              c.w = Math.min(c.w, e.w);
              if (!MAJOR.has(e.kind) && !e.bus) c.major = false;
              if (!passes(at) || at === n) break;
              let f = at.e.find((o) => o !== e);
              if (used.has(f)) break;
              e = f;
            }
            c.to = at;
            c.p = p;
            c.len = p.reduce((s, q, i) => (i ? s + hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
            chains.push(c);
          }
      yield;
      // Sehr kurze Stücke gehören zur Kreuzung, ausser sie sind Teil eines Kreisels
      let root = new Map(),
        find = (n) => {
          while (root.has(n)) n = root.get(n);
          return n;
        };
      for (let c of chains) {
        let p = c.p;
        c.round = c.one && turned(heading(p[0], p[1]), heading(p.at(-2), p.at(-1))) > 0.35;
        c.short = c.len < (c.round ? 6 : 13);
        if (c.short) {
          let a = find(c.from),
            b = find(c.to);
          if (a !== b) {
            root.set(a, b);
            b.rim ||= a.rim;
            b.core ||= a.core;
          }
        }
      }
      let lanes = [],
        cross = new Map(),
        join = (n, e) => {
          n = find(n);
          if (!cross.has(n)) cross.set(n, []);
          cross.get(n).push(e);
        };
      for (let c of chains) {
        if (c.short) continue;
        let mid = smoothPath(resample(c.p), c.round ? 1 : 3);
        for (let back of c.one ? [false] : [false, true]) {
          let line = back ? [...mid].reverse() : mid,
            n = line.length,
            best = null,
            want = Math.max(1.35, c.w / 2);
          for (let o of c.one ? [0, 0.5, -0.5, 1, -1] : [want, want - 0.3, want - 0.6]) {
            if (!c.one && o < 1) break;
            let p = line.map((q, i) => {
              let [a, b] = line[Math.max(0, i - 1)],
                [d, e] = line[Math.min(n - 1, i + 1)],
                l = hypot(d - a, e - b) || 1;
              return [q[0] - ((e - b) / l) * o, q[1] + ((d - a) / l) * o];
            });
            if (!c.round) p = smoothPath(p, 3);
            let g = c.deck ? 3 : Math.min(...p.map((q) => gapAt(q[0], q[1])));
            if (!best || g > best.g) best = { g, p };
            if (g > 1.08) break;
          }
          if (best.g < 0.9) continue;
          let l = { p: best.p, c, cut: [0, 0], from: back ? c.to : c.from, to: back ? c.from : c.to };
          lanes.push(l);
          join(l.from, [l, 0]);
          join(l.to, [l, 1]);
        }
        yield;
      }
      // Spurenden zurücknehmen, bis sie an der Kreuzung genug Platz zueinander haben
      for (let ends of cross.values()) {
        if (
          new Set(ends.map((e) => e[0].c)).size < 2 &&
          !find(ends[0][1] ? ends[0][0].to : ends[0][0].from).core
        )
          continue;
        for (let round = 0; round < 30; round++) {
          let trim = [];
          for (let e of ends) {
            let [l, w] = e,
              n = l.p.length;
            if (l.cut[w] >= n * (l.c.round ? 0.28 : 0.4) - 1) continue;
            let q = w ? l.p[n - 1 - l.cut[1]] : l.p[l.cut[0]];
            if (
              round < (n < 26 ? 4 : 7) ||
              ends.some(([o, u]) => {
                if (o.c === l.c) return false;
                let m = o.p.length - 1;
                for (let i = o.cut[u]; i < Math.min(m, o.cut[u] + 26); i++) {
                  let r = o.p[u ? m - i : i];
                  if (hypot(r[0] - q[0], r[1] - q[1]) < 3.4) return true;
                }
                return false;
              })
            )
              trim.push(e);
          }
          if (!trim.length) break;
          for (let [l, w] of trim) l.cut[w]++;
        }
        yield;
      }
      // Jede Spur in Abschnitte teilen, jeder mit eigenem Tempo je nach Kurve
      let out = [];
      for (let l of lanes) {
        let p = l.p.slice(l.cut[0], l.p.length - l.cut[1]),
          bend = bendOf(p),
          n = p.length - 1,
          k = Math.max(1, Math.floor(n / 22)),
          ok = fitting(p, l.c.major, l.c.deck) & (l.c.busOnly ? 4 : 7),
          last = null,
          end = find(l.to);
        for (let i = 0; i < k; i++) {
          let a = Math.round((n * i) / k),
            b = Math.round((n * (i + 1)) / k),
            turn = Math.max(...bend.slice(a, b + 1)),
            s = makeSeg(p.slice(a, b + 1), {
              lane: true,
              lim: Math.max(3, Math.min(l.c.lim, Math.sqrt(2.2 / Math.max(turn, 0.01)))),
              turn,
              exit: false,
            });
          s.ok = ok;
          s.deck = l.c.deck;
          if (last) last.to = [s];
          else l.first = s;
          last = s;
          out.push(s);
        }
        last.exit = end.rim || end.core;
        l.last = last;
        l.p = p;
        yield;
      }
      yield;
      // Verbindungen über die Kreuzung, nur auf der Fahrbahn
      for (let [node, ends] of cross) {
        let spot = { busy: [], list: [] },
          near = [...edges.values()].filter((e) => lineGap(e.a.x, e.a.z, e.b.x, e.b.z, node.x, node.z) < 32);
        for (let [l, w] of ends)
          if (w)
            for (let [o, u] of ends)
              if (!u && o.c !== l.c)
                curve(
                  l.last,
                  o.first,
                  spot,
                  l.c.major && o.c.major,
                  (q) => near.some((e) => lineGap(e.a.x, e.a.z, e.b.x, e.b.z, q[0], q[1]) < e.w + 0.9),
                  out,
                );
        foesOf(spot);
        yield;
      }
      // Anschluss an die Strassen der Altstadt
      let found = [],
        rim = (X, Z) =>
          X < NET_EDGE[0] + 14 || X > NET_EDGE[1] - 14 || Z < NET_EDGE[2] + 14 || Z > NET_EDGE[3] - 14;
      for (let l of lanes)
        for (let s of coreSegs) {
          if (!s.lane) continue;
          let m = s.n - 1;
          if (
            find(l.from).core &&
            rim(s.x[m], s.z[m]) &&
            hypot(s.x[m] - l.first.x[0], s.z[m] - l.first.z[0]) < 16
          ) {
            let c = curve(s, l.first, { busy: [], list: [] }, l.c.major, null, out, 1);
            if (c) {
              s.to.pop();
              found.push([s, c]);
            }
          }
          let n = l.last.n - 1;
          if (
            find(l.to).core &&
            rim(s.x[0], s.z[0]) &&
            hypot(s.x[0] - l.last.x[n], s.z[0] - l.last.z[n]) < 16
          )
            curve(l.last, s, { busy: [], list: [] }, l.c.major, null, out, 1);
        }
      // Sackgassen streichen, bis jede Spur weiterführt
      for (let bit of [1, 2, 4])
        for (let again = true; again;) {
          again = false;
          for (let s of out)
            if (s.ok & bit && !s.exit && !s.to.some((o) => o.ok & bit)) {
              s.ok &= ~bit;
              again = true;
            }
          yield;
        }
      return { x: cx, z: cz, segs: out, links: found, twins: new Map(out.map((s) => [sign(s), s])) };
    }
    const sign = (s) => [s.x[0], s.z[0], s.x[s.n - 1], s.z[s.n - 1]].map((v) => v.toFixed(1)).join();
    // Weiche Kurve vom Ende einer Spur zum Anfang der nächsten
    function curve(l, o, spot, major, onRoad, out, most = 2.5) {
      let n = l.n - 1,
        P = [l.x[n], l.z[n]],
        P0 = [l.x[Math.max(0, n - 2)], l.z[Math.max(0, n - 2)]],
        Q = [o.x[0], o.z[0]],
        Q1 = [o.x[Math.min(2, o.n - 1)], o.z[Math.min(2, o.n - 1)]],
        d = hypot(Q[0] - P[0], Q[1] - P[1]),
        e = heading(P0, P),
        f = heading(Q, Q1);
      if (turned(e, f) > most || d < 1.2 || turned(e, heading(P, Q)) > 1.5) return null;
      for (let h of [0.4, 0.55, 0.3]) {
        let k = d * h,
          c = [P, [P[0] + sin(e) * k, P[1] - cos(e) * k], [Q[0] - sin(f) * k, Q[1] + cos(f) * k], Q],
          p = [];
        for (let i = 0; i <= 40; i++) {
          let t = i / 40,
            s = 1 - t,
            W = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
          p.push([0, 1].map((j) => W.reduce((m, w, i) => m + w * c[i][j], 0)));
        }
        p = resample(p);
        let turn = Math.max(...bendOf(p));
        if (turn > 0.3 || (onRoad && !p.every(onRoad))) continue;
        let ok = fitting(p, major);
        if (!(ok & l.ok & o.ok)) continue;
        let s = makeSeg(p, {
          lane: false,
          turn,
          lim: Math.max(3, Math.min(9, Math.sqrt(2.2 / Math.max(turn, 0.01)))),
          spot,
          prev: l,
          next: o,
          foes: new Set(),
        });
        s.ok = ok;
        s.to = [o];
        spot.list.push(s);
        l.to.push(s);
        out.push(s);
        return s;
      }
      return null;
    }
    function foesOf(spot) {
      for (let s of spot.list)
        for (let o of spot.list)
          if (s !== o && s.prev !== o.prev && !s.foes.has(o)) {
            let near = false;
            for (let i = 0; i < s.n && !near; i++)
              for (let j = 0; j < o.n; j++)
                if (hypot(s.x[i] - o.x[j], s.z[i] - o.z[j]) < 3.1) {
                  near = true;
                  break;
                }
            if (near) {
              s.foes.add(o);
              o.foes.add(s);
            }
          }
    }
    // Neues Netz übernehmen: wer unterwegs ist, fährt auf den gleichen Abschnitten im neuen weiter
    function useNet(next) {
      for (let [s, c] of links) {
        let k = s.to.indexOf(c);
        if (k >= 0) s.to.splice(k, 1);
      }
      links = next.links;
      for (let [s, c] of links) s.to.push(c);
      if (net) {
        let twin = (s) => next.twins.get(sign(s));
        for (let s of net.segs) {
          let t = twin(s);
          if (t && t.lane == s.lane) {
            s.to = t.to;
            s.exit = t.exit;
          }
        }
        let core = new Set(coreSegs);
        for (let ve of fleet) {
          let ai = ve.ai;
          if (!ai || ![...ai.path, ...ai.hold].every((s) => core.has(s) || twin(s))) continue;
          let swap = (s) => (core.has(s) ? s : twin(s));
          ai.path = ai.path.map(swap);
          for (let s of ai.hold)
            if (!core.has(s)) {
              let k = s.spot.busy.indexOf(ve);
              if (k >= 0) s.spot.busy.splice(k, 1);
              twin(s).spot.busy.push(ve);
            }
          ai.hold = ai.hold.map(swap);
        }
      }
      net = next;
      net.lanes = net.segs.filter((s) => s.lane && s.ok);
    }
    // Auswahl für enterTraffic: Altstadt, Quartier oder beides
    let mode = '';
    function pickSegs() {
      let m = !leaving() || !net ? 'in' : far() ? 'out' : 'both',
        key = m + (m == 'in' ? '' : net.x + ',' + net.z);
      if (key == mode) return;
      mode = key;
      segs.length = 0;
      if (m != 'out') segs.push(...coreSegs);
      if (m != 'in') segs.push(...net.lanes);
      RING[0] = m == 'in' ? coreRing[0] : 60;
      RING[1] = m == 'in' ? coreRing[1] : 165;
    }
    function trafficNet() {
      if (!leaving()) {
        building = null;
        pickSegs();
        return;
      }
      if (
        !building &&
        (!net || hypot(game.x - net.x, game.z - net.z) > 70) &&
        tilesAround(game.x, game.z, NET).every((k) => districts.tiles.get(k)?.ground)
      )
        building = makeNet(game.x, game.z);
      if (building) {
        let end = performance.now() + DETAIL.build,
          r;
        do r = building.next();
        while (!r.done && performance.now() < end);
        if (r.done) {
          building = null;
          useNet(r.value);
        }
      }
      pickSegs();
      // Nach einem Sprung sofort wieder Verkehr
      let open = arrived > 0 && net && hypot(game.x - net.x, game.z - net.z) < 80;
      for (let ve of fleet) {
        if (ve === game.ride || ve === ownCar || ve.left) continue;
        if (ve.ai && hypot(ve.x - game.x, ve.z - game.z) > 340) releaseTraffic(ve);
        if (!ve.ai) {
          if (open) enterTraffic(ve, true);
          if (!ve.ai) {
            ve.x = 9e4 + fleet.indexOf(ve) * 60;
            ve.z = 9e4;
          }
        }
      }
      if (open) arrived = 0;
    }

    // ---- Passanten ----
    // Strassen und Wege einer Kachel als Strecken [x1,z1,x2,z2,halbe Breite,Art,Name]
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
    const PATHS = new Set(['footway', 'path', 'pedestrian', 'living_street']),
      CARS = new Set([...Object.keys(DRIVABLE), 'trunk', 'motorway', 'motorway_link', 'trunk_link']);
    const spotOf = (p) => {
      let t = (((((cityTime - (p.lag || 0)) * 0.001 * p.speed) / p.L + p.offset * 2) % 2) + 2) % 2,
        m = t > 1 ? 2 - t : t;
      return [p.X + (p.U - p.X) * m, p.Z + (p.V - p.Z) * m];
    };
    // Eine gerade Strecke auf dem Trottoir oder einem Fussweg suchen
    function stroll(p, open) {
      let keys = tilesAround(game.x, game.z, 80).filter((k) => districts.tiles.get(k)?.ground);
      if (!keys.length) return false;
      let t = districts.tiles.get(keys[Math.floor(Math.random() * keys.length)]),
        all = linesOf(t);
      if (!all.length) return false;
      let [a, b, c, d, w, kind, , bridge] = all[Math.floor(Math.random() * all.length)],
        road = SIDEWALK.has(kind),
        l = hypot(c - a, d - b);
      if (bridge || (!road && !PATHS.has(kind)) || l < 11) return false;
      let o = road ? (w + 0.9) * (Math.random() < 0.5 ? -1 : 1) : Math.random() - 0.5,
        len = Math.min(l - 3, 14 + Math.random() * 32),
        s = 1.5 + Math.random() * (l - 3 - len),
        ux = (c - a) / l,
        uz = (d - b) / l,
        at = (q) => [a + ux * q - uz * o, b + uz * q + ux * o],
        [X, Z] = at(s),
        [U, V] = at(s + len),
        D = hypot((X + U) / 2 - game.x, (Z + V) / 2 - game.z);
      if (D < 20 || D > 90) return false;
      let roadsHere = all.filter(
        (e) => CARS.has(e[5]) && lineGap(e[0], e[1], e[2], e[3], (X + U) / 2, (Z + V) / 2) < len / 2 + 8,
      );
      for (let q = 0; q <= len; q += 0.8) {
        let [u, w] = at(s + q);
        if (
          inCore(u, w) ||
          districtGap(u, w) < 0.45 ||
          roadsHere.some((e) => lineGap(e[0], e[1], e[2], e[3], u, w) < e[4] + 0.25)
        )
          return false;
      }
      let n = { X, Z, U, V, L: len, offset: Math.random(), speed: 0.25 + Math.random() * 0.06, lag: 0 },
        [u, v] = spotOf(n),
        m = hypot(u - game.x, v - game.z);
      n.speed = p.home?.speed || p.speed;
      if (open ? m < 14 : m < 57 && (m < 20 || seen(u, v, 1))) return false;
      p.home ||= { X: p.X, Z: p.Z, U: p.U, V: p.V, L: p.L, offset: p.offset, speed: p.speed };
      Object.assign(p, n, { ox: 0, oz: 0, still: 0, waits: false, turn: false });
      return true;
    }
    let turnNext = 0;
    function crowd() {
      let out = leaving(),
        away = 0;
      for (let p of people) if (p.home) away++;
      for (let n = arrived > 0 ? people.length : 5; n > 0; n--) {
        let p = people[turnNext++ % people.length],
          [u, v] = spotOf(p),
          D = hypot(u - game.x, v - game.z);
        if (p.home) {
          if (!out) {
            let [h, k] = spotOf({ ...p.home, lag: 0 }),
              m = hypot(h - game.x, k - game.z);
            if (arrived > 0 || ((D > 57 || !seen(u, v, 1)) && (m > 57 || (m > 12 && !seen(h, k, 1)))))
              Object.assign(p, p.home, { home: null, ox: 0, oz: 0, lag: 0, waits: false, turn: false });
          } else if (D > 105) stroll(p, arrived > 0);
        } else if (out && D > 110 && away < CROWD)
          for (let k = arrived > 0 ? 12 : 3; k > 0; k--)
            if (stroll(p, arrived > 0)) {
              away++;
              break;
            }
      }
    }

    // ---- Laternen und parkierte Autos ----
    const painted = new T.MeshStandardMaterial({ vertexColors: true }),
      UP = new T.Vector3(0, 1, 0);
    const lampGeo = (() => {
      let pos = [],
        nor = [],
        col = [],
        c = new T.Color();
      for (let [y, w, h, color] of [
        [2.3, 0.11, 4.6, 0x3a3f42],
        [0.3, 0.2, 0.6, 0x3a3f42],
        [4.72, 0.62, 0.12, 0x2c3033],
        [4.6, 0.42, 0.14, 0xfff1cf],
      ]) {
        let g = slat.toNonIndexed();
        g.scale(w, h, w);
        g.translate(0, y, 0);
        c.set(color);
        pos.push(...g.attributes.position.array);
        nor.push(...g.attributes.normal.array);
        for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
      }
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      return g;
    })();
    let parkedGeo = null;
    function furnish(t) {
      let r = dice(t.i * 613 + t.j * 71 + 9000),
        all = linesOf(t),
        lamps = [],
        cars = [],
        half = districts.tile / 2,
        mine = (X, Z) =>
          Math.abs(X - t.cx) < half && Math.abs(Z - t.cz) < half && !inCore(X, Z) && !onRails(X, Z);
      for (let [name, kind, bridge, , p] of t.roads) {
        if (bridge || !SIDEWALK.has(kind)) continue;
        let w = width(kind) / 2,
          pts = [],
          L = 0;
        for (let i = 0; i < p.length; i += 2) pts.push([t.cx + p[i] / 100, t.cz + p[i + 1] / 100]);
        for (let i = 1; i < pts.length; i++) L += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        let spot = (s, o) => {
          for (let i = 1; i < pts.length; i++) {
            let [a, b] = pts[i - 1],
              [c, d] = pts[i],
              l = hypot(c - a, d - b);
            if (s <= l || i == pts.length - 1) {
              let k = s / l;
              return [
                a + (c - a) * k - ((d - b) / l) * o,
                b + (d - b) * k + ((c - a) / l) * o,
                heading(pts[i - 1], pts[i]),
              ];
            }
            s -= l;
          }
        };
        let side = r() < 0.5 ? 1 : -1;
        for (let s = Math.min(15, L / 2); L > 18 && s < L - 3; s += 30) {
          side = -side;
          for (let o of [side, -side]) {
            let [X, Z] = spot(s, o * (w + 1.95));
            if (
              !mine(X, Z) ||
              districtGap(X, Z) < 0.35 ||
              all.some(
                (e) =>
                  lineGap(e[0], e[1], e[2], e[3], X, Z) <
                  (CARS.has(e[5]) || e[5] == 'service' ? e[4] + 0.6 : 0.5),
              ) ||
              lamps.some((q) => hypot(q[0] - X, q[1] - Z) < 16)
            )
              continue;
            lamps.push([X, Z]);
            break;
          }
        }
        if (kind == 'residential' && r() < 0.6) {
          let o = (r() < 0.5 ? 1 : -1) * 3.35;
          for (let s = 8; s < L - 8 && cars.length < DETAIL.cars; s += 6.3) {
            if (r() > 0.5) continue;
            let [X, Z, A] = spot(s, o);
            if (r() < 0.5) A += PI;
            let dx = sin(A),
              dz = -cos(A),
              three = [-1.05, 0, 1.05].map((q) => [X + dx * q, Z + dz * q, 0.84]);
            if (
              !mine(X, Z) ||
              three.some(
                ([u, v]) =>
                  districtGap(u, v) < 0.95 ||
                  lamps.some((q) => hypot(q[0] - u, q[1] - v) < 1.2) ||
                  all.some(
                    (e) =>
                      lineGap(e[0], e[1], e[2], e[3], u, v) <
                      (e[5] == kind && e[6] == name ? 3.2 : e[4] + (DRIVABLE[e[5]] ? 3.5 : 1.1)),
                  ),
              )
            )
              continue;
            cars.push([X, Z, A, three]);
          }
        }
      }
      let group = new T.Group(),
        O = new T.Object3D(),
        c = new T.Color(),
        y = (X, Z) => tileHeight(t, X, Z);
      let add = (geo, m, n) => {
        let o = new T.InstancedMesh(geo, m, n);
        o.castShadow = o.receiveShadow = true;
        group.add(o);
        return o;
      };
      if (lamps.length) {
        let o = add(lampGeo, painted, lamps.length);
        lamps.forEach(([X, Z], i) => {
          O.position.set(X, y(X, Z), Z);
          O.updateMatrix();
          o.setMatrixAt(i, O.matrix);
          t.trunks.push([X, Z, 0.14]);
        });
        o.computeBoundingSphere();
      }
      if (cars.length) {
        parkedGeo ||= carBody(VEHICLES.klein, 0xf2f2f2);
        let o = add(parkedGeo, paintwork, cars.length),
          k = VEHICLES.klein,
          l = k.wb / 2,
          w = k.hw * 0.85;
        O.rotation.order = 'YXZ';
        cars.forEach(([X, Z, A, three], i) => {
          let s = sin(A),
            e = cos(A),
            f = y(X + s * l, Z - e * l),
            b = y(X - s * l, Z + e * l);
          O.position.set(X, (f + b) / 2, Z);
          O.rotation.set(
            atan2(f - b, l * 2),
            -A,
            atan2(y(X + e * w, Z + s * w) - y(X - e * w, Z - s * w), w * 2),
          );
          O.updateMatrix();
          o.setMatrixAt(i, O.matrix);
          o.setColorAt(i, c.set(CAR_PAINTS[Math.floor(r() * CAR_PAINTS.length)]));
          t.trunks.push(...three);
        });
        o.computeBoundingSphere();
      }
      t.life = { group, lamps, cars };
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
        min = LIGHTS[0];
      for (let t of districts.tiles.values()) {
        if (!t.ground || !t.group) continue;
        let d = tileDistance(t, game.x, game.z);
        if (t.life) t.life.group.visible = d < LIGHTS[1];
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
      if (hypot(game.x - lastX, game.z - lastZ) > 45) arrived = 12;
      lastX = game.x;
      lastZ = game.z;
      if (!dt) return;
      streetLights();
      trafficNet();
      crowd();
      arrived = Math.max(0, arrived - dt);
    };
    // Für Prüfskripte: das aktuelle Strassennetz
    lifeNet = () => net;
  }
}
