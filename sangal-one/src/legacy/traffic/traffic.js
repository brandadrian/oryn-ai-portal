// SANGAL ONE · Verkehr: Strassennetz aus den OSM-Daten, Fahrspuren rechts, Kreuzungen und Fahrzeuge ausserhalb der Fussgängerzone
// Raster mit dem Abstand zum nächsten Hindernis (Häuser, Bäume, Stände, Laternen)
import { game } from '../core/state.js';
import { districtGap } from './district-life.js';
import { blocks } from '../core/parts.js';
import { collisions } from '../city/trees.js';
import { MONUMENTS, solid } from '../people/player.js';
import { footprint } from '../city/terrain.js';
import { C, PI, atan2, cos, hypot, sin } from '../core/renderer.js';
import { data } from '../core/loaded-data.js';
import { VEHICLES, addVehicle, fleet, meetsVehicle, ownCar, rectDistance, rectsMeet } from './vehicles.js';
import { DETAIL } from '../core/quality/levels.js';
import { boardLine, busStops, followLine } from './bus-rides.js';
import { railAhead } from './railway.js';
import { people } from '../people/people.js';
import { clearPeople, honk } from '../people/reactions.js';

export let px_, pz_, TRAFFIC_MIX, lastSpot, trafficMade, scanHit;
export const GAP = { x: -345, z: -415, s: 0.5, w: 1140, h: 1340, d: null };
export function gapAt(X, Z) {
  let i = Math.floor((X - GAP.x) / GAP.s),
    j = Math.floor((Z - GAP.z) / GAP.s);
  return i < 0 || j < 0 || i >= GAP.w || j >= GAP.h
    ? typeof districtGap == 'function'
      ? districtGap(X, Z)
      : 0
    : GAP.d[j * GAP.w + i];
}
export const ONE_WAY = new Set([
  28653911, 8079171, 137896221, 74284012, 74284014, 74284255, 28653791, 310025503,
]);
export const NO_TRAFFIC = new Set([8081627]);
export const NET_EDGE = [-338, 217, -408, 247];
export function carStreet(id, p, h) {
  return (
    !NO_TRAFFIC.has(+id) &&
    (['primary', 'secondary', 'tertiary', 'residential'].includes(h) ||
      (h == 'living_street' && p.every(([X, Z]) => Z < -160 || X < -190)))
  );
}
export const segs = [];
export const crossings = [];
export function makeSeg(pts, o) {
  let n = pts.length,
    l = 0;
  for (let i = 1; i < n; i++) l += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return {
    x: Float32Array.from(pts, (p) => p[0]),
    z: Float32Array.from(pts, (p) => p[1]),
    n,
    len: l,
    to: [],
    ok: 0,
    ...o,
  };
}
// Gleichmässige Punkte im Abstand von rund einem Meter
export function resample(p, step = 1) {
  let L = 0,
    at = [0];
  for (let i = 1; i < p.length; i++) at.push((L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])));
  let n = Math.max(2, Math.round(L / step) + 1),
    out = [];
  for (let i = 0, k = 1; i < n; i++) {
    let s = (L * i) / (n - 1);
    while (k < p.length - 1 && at[k] < s) k++;
    let f = (s - at[k - 1]) / (at[k] - at[k - 1] || 1);
    out.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * f, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * f]);
  }
  return out;
}
export function smoothPath(p, r) {
  return p.map((q, i) => {
    let k = Math.min(r, i, p.length - 1 - i),
      X = 0,
      Z = 0;
    for (let j = -k; j <= k; j++) {
      X += p[i + j][0];
      Z += p[i + j][1];
    }
    return [X / (2 * k + 1), Z / (2 * k + 1)];
  });
}
// Spur neben der Mittellinie: so nah wie möglich bei want, aber mit Abstand zu Hindernissen
export function laneBeside(mid, want, lo, hi) {
  let steps = [];
  for (let o = lo; o <= hi + 0.01; o += 0.4) steps.push(o);
  let cost = steps.map(() => 0),
    back = [],
    n = mid.length,
    at = (i, o) => {
      let [a, b] = mid[Math.max(0, i - 1)],
        [c, d] = mid[Math.min(n - 1, i + 1)],
        l = hypot(c - a, d - b) || 1;
      return [mid[i][0] - ((d - b) / l) * o, mid[i][1] + ((c - a) / l) * o];
    };
  for (let i = 0; i < n; i++) {
    let next = [],
      from = [];
    steps.forEach((o, k) => {
      let q = gapAt(...at(i, o)),
        c = q < 1.3 ? 1e6 : (o - want) ** 2 * 0.3 + (q < 1.75 ? (1.75 - q) * 9 : 0),
        best = Infinity,
        b = k;
      for (let j = Math.max(0, k - 1); j <= Math.min(steps.length - 1, k + 1); j++) {
        let e = cost[j] + (j == k ? 0 : 2.2);
        if (e < best) {
          best = e;
          b = j;
        }
      }
      next.push(c + best);
      from.push(b);
    });
    cost = next;
    back.push(from);
  }
  let k = cost.indexOf(Math.min(...cost)),
    bad = cost[k] >= 1e6,
    out = [];
  for (let i = n - 1; i >= 0; i--) {
    out[i] = steps[k];
    k = back[i][k];
  }
  if (bad) {
    return null;
  }
  let pts = smoothPath(
    out.map((o, i) => at(i, o)),
    4,
  );
  return pts.every((p) => gapAt(...p) >= 1.15) ? pts : null;
}
export function buildStreets() {
  // Knoten: Wegenden und gemeinsame Punkte
  let id = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1),
    inEdge = ([X, Z]) => X > NET_EDGE[0] && X < NET_EDGE[1] && Z > NET_EDGE[2] && Z < NET_EDGE[3],
    uses = new Map(),
    ways = [];
  for (let [wid, p, b, h] of data) {
    if (b || !h || !carStreet(wid, p, h)) continue;
    let part = [];
    for (let q of [...p, null]) {
      if (q && inEdge(q)) {
        part.push(q);
        continue;
      }
      if (part.length > 1) ways.push({ p: part, h, one: ONE_WAY.has(+wid) });
      part = [];
    }
  }
  for (let w of ways)
    w.p.forEach((q, i) => {
      let k = id(q);
      uses.set(k, (uses.get(k) || 0) + (i == 0 || i == w.p.length - 1 ? 1 : 2));
    });
  let bits = [];
  for (let w of ways) {
    let from = 0;
    for (let i = 1; i < w.p.length; i++)
      if (i == w.p.length - 1 || uses.get(id(w.p[i])) > 2) {
        bits.push({ ...w, p: w.p.slice(from, i + 1) });
        from = i;
      }
  }
  // Stücke an Punkten mit genau zwei Nachbarn verbinden
  for (let again = true; again;) {
    again = false;
    for (let b of bits) {
      let k = id(b.p.at(-1));
      if (uses.get(k) != 2) continue;
      let o = bits.find(
        (o) => o !== b && o.one == b.one && (id(o.p[0]) == k || (!o.one && id(o.p.at(-1)) == k)),
      );
      if (!o) continue;
      let q = id(o.p[0]) == k ? o.p : [...o.p].reverse();
      b.p = [...b.p, ...q.slice(1)];
      uses.set(k, 9);
      bits.splice(bits.indexOf(o), 1);
      again = true;
      break;
    }
  }
  let length = (p) => p.reduce((s, q, i) => (i ? s + hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  // Sehr kurze Stücke gehören zur Kreuzung: ihre Enden zusammenlegen
  let root = {},
    find = (k) => {
      while (root[k] && root[k] !== k) k = root[k];
      return k;
    };
  for (let b of bits)
    if (length(b.p) < 13) {
      let u = find(id(b.p[0])),
        w = find(id(b.p.at(-1)));
      if (u !== w) root[u] = w;
    }
  let lanes = [],
    cross = {};
  bits.forEach((b, chain) => {
    if (length(b.p) < 13) return;
    let mid = smoothPath(resample(b.p), 4),
      rev = [...mid].reverse(),
      want = b.h == 'residential' || b.h == 'living_street' ? 1.6 : 1.9,
      A,
      B = null;
    if (b.one) A = laneBeside(mid, 0, -3.2, 3.2);
    else {
      A = laneBeside(mid, want, 1.4, 4.6);
      B = laneBeside(rev, want, 1.4, 4.6);
      // Engstelle: die Mittellinie etwas zur Seite rücken, damit beide Richtungen Platz haben
      for (let e of [0.8, -0.8, 1.6, -1.6, 2.4, -2.4])
        if (!A || !B) {
          let m = mid.map(([X, Z], i) => {
            let [a, b] = mid[Math.max(0, i - 1)],
              [c, d] = mid[Math.min(mid.length - 1, i + 1)],
              l = hypot(c - a, d - b) || 1;
            return [X - ((d - b) / l) * e, Z + ((c - a) / l) * e];
          });
          A = laneBeside(m, want, 1.4, 4.6);
          B = laneBeside([...m].reverse(), want, 1.4, 4.6);
        }
      if (!A || !B) {
        B = null;
        A = laneBeside(mid, 0, -3.2, 3.2) || laneBeside(mid, 0, -8, 8);
      }
    }
    for (let [p, m] of [
      [A, b.p],
      [B, [...b.p].reverse()],
    ])
      if (p)
        lanes.push({
          p,
          chain,
          from: find(id(m[0])),
          to: find(id(m.at(-1))),
          lim: b.h == 'living_street' ? 5 : b.h == 'residential' ? 6.6 : 9,
          cut: [0, 0],
        });
  });
  for (let l of lanes) {
    (cross[l.from] ||= []).push([l, 0]);
    (cross[l.to] ||= []).push([l, 1]);
  }
  // Spurenden zurücknehmen, bis sie an der Kreuzung genug Platz zueinander haben
  for (let ends of Object.values(cross)) {
    if (new Set(ends.map((e) => e[0].chain)).size < 2) continue;
    for (let round = 0; round < 32; round++) {
      let trim = [];
      for (let e of ends) {
        let [l, w] = e,
          n = l.p.length - l.cut[0] - l.cut[1];
        if (n < 9) continue;
        let q = w ? l.p[l.p.length - 1 - l.cut[1]] : l.p[l.cut[0]];
        if (
          round < (l.p.length < 26 ? 4 : 7) ||
          ends.some(
            ([o]) =>
              o.chain != l.chain &&
              o.p.slice(o.cut[0], o.p.length - o.cut[1]).some((r) => hypot(r[0] - q[0], r[1] - q[1]) < 3.4),
          )
        )
          trim.push(e);
      }
      if (!trim.length) break;
      for (let [l, w] of trim) l.cut[w]++;
    }
  }
  let keep = (p) =>
    p[0] < NET_EDGE[0] + 18 || p[0] > NET_EDGE[1] - 18 || p[1] < NET_EDGE[2] + 18 || p[1] > NET_EDGE[3] - 18;
  for (let l of lanes) {
    l.p = l.p.slice(l.cut[0], l.p.length - l.cut[1]);
    l.seg = makeSeg(l.p, { lane: true, lim: l.lim, exit: keep(l.p.at(-1)) });
    segs.push(l.seg);
  }
  // Verbindungen über die Kreuzung als weiche Kurven
  for (let ends of Object.values(cross)) {
    let spot = { busy: [], list: [] };
    crossings.push(spot);
    for (let [l, w] of ends)
      if (w)
        for (let [o, u] of ends)
          if (!u && o.chain != l.chain) {
            let P = l.p.at(-1),
              P0 = l.p.at(-3) || l.p[0],
              Q = o.p[0],
              Q1 = o.p[2] || o.p.at(-1),
              d = hypot(Q[0] - P[0], Q[1] - P[1]),
              e = atan2(P[0] - P0[0], -(P[1] - P0[1])),
              f = atan2(Q1[0] - Q[0], -(Q1[1] - Q[1])),
              bend = Math.abs(atan2(sin(f - e), cos(f - e)));
            if (bend > 2.5 || d < 1.5) continue;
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
              let turn = 0;
              for (let i = 2; i < p.length; i++) {
                let g = atan2(p[i - 1][0] - p[i - 2][0], -(p[i - 1][1] - p[i - 2][1])),
                  r = atan2(p[i][0] - p[i - 1][0], -(p[i][1] - p[i - 1][1]));
                turn = Math.max(
                  turn,
                  Math.abs(atan2(sin(r - g), cos(r - g))) /
                    hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]),
                );
              }
              if (turn > 0.3 || p.some((q) => gapAt(...q) < 1.15)) continue;
              let s = makeSeg(p, {
                lane: false,
                turn,
                lim: turn < 0.03 ? 9 : Math.max(3.2, Math.min(9, Math.sqrt(2.4 / turn))),
                spot,
                prev: l.seg,
                next: o.seg,
                foes: new Set(),
              });
              s.to = [o.seg];
              spot.list.push(s);
              segs.push(s);
              l.seg.to.push(s);
              break;
            }
          }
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
  // Welcher Typ passt wo durch? Fahrzeug der Länge nach abfahren
  for (let t of [VEHICLES.klein, VEHICLES.van, VEHICLES.bus]) {
    let fits = (path, a, b) => {
      for (let s = a; s <= b; s += 1) {
        onPath(path, s + t.wb / 2);
        let X = px_,
          Z = pz_;
        onPath(path, s - t.wb / 2);
        let dx = X - px_,
          dz = Z - pz_,
          l = hypot(dx, dz) || 1,
          mx = (X + px_) / 2,
          mz = (Z + pz_) / 2,
          e = t.hl - t.hw * 0.75,
          n = Math.ceil(e / 1.1);
        for (let i = -n; i <= n; i++)
          if (gapAt(mx + ((dx / l) * e * i) / n, mz + ((dz / l) * e * i) / n) < t.hw + 0.02) return false;
      }
      return true;
    };
    for (let s of segs) {
      let path = s.lane ? [s] : [s.prev, s, s.next],
        o = s.lane ? 0 : s.prev.len,
        good = s.lane ? fits(path, t.hl, s.len - t.hl) : fits(path, o - 1, o + s.len + t.hl);
      if (good && !(t.bit == 4 && s.turn > 0.19)) s.ok |= t.bit;
    }
    // Sackgassen streichen, bis jede Spur weiterführt
    for (let again = true; again;) {
      again = false;
      for (let s of segs)
        if (s.ok & t.bit && !s.exit && !s.to.some((o) => o.ok & t.bit)) {
          s.ok &= ~t.bit;
          again = true;
        }
    }
  }
}
export function onPath(path, d, from = 0) {
  while (from < path.length - 1 && d > path[from].len) {
    d -= path[from].len;
    from++;
  }
  let s = path[from],
    f = (d / s.len) * (s.n - 1),
    i = Math.max(0, Math.min(s.n - 2, Math.floor(f)));
  f -= i;
  px_ = s.x[i] + (s.x[i + 1] - s.x[i]) * f;
  pz_ = s.z[i] + (s.z[i + 1] - s.z[i]) * f;
}
export const AHEAD = 34;
export const RING = [28, 150];
export const trafficOn = true;
// Sichtlinie von der Kamera: im Bild und nicht von Häusern verdeckt?
export function seen(X, Z, r = 4) {
  let dx = X - C.position.x,
    dz = Z - C.position.z,
    l = hypot(dx, dz);
  if (l < r + 3) return true;
  if (l > 260) return false;
  let yaw = -C.rotation.y,
    f = dx * sin(yaw) - dz * cos(yaw),
    q = Math.abs(dx * cos(yaw) + dz * sin(yaw)),
    t = Math.tan((C.fov * PI) / 360) * C.aspect;
  if (f < -r || q > Math.max(0, f) * t + r * 1.6) return false;
  for (let s = 2; s < l - r; s += 1.2)
    if (solid(C.position.x + (dx / l) * s, C.position.z + (dz / l) * s)) return false;
  return true;
}
export function seenCar(X, Z, A, hl) {
  return (
    seen(X, Z) || seen(X + sin(A) * hl, Z - cos(A) * hl, 1.5) || seen(X - sin(A) * hl, Z + cos(A) * hl, 1.5)
  );
}
// An einer freien Stelle nahe der Spielfigur einsetzen, ausser Sicht (anfangs und nach einem Sprung auch sichtbar)
export function enterTraffic(ve, open) {
  if (ve === game.ride || !segs.length) return false; // ohne Strassen ringsum, etwa im Wald
  let t = ve.type;
  for (let n = 0; n < 24; n++) {
    let s = segs[Math.floor(Math.random() * segs.length)];
    if (!s.lane || !(s.ok & t.bit) || s.len < t.hl * 2 + 6) continue;
    let d = t.hl + 2 + Math.random() * (s.len - t.hl * 2 - 4);
    onPath([s], d);
    let X = px_,
      Z = pz_,
      l = hypot(X - game.x, Z - game.z);
    if (l < RING[0] || l > RING[1]) continue;
    onPath([s], d + t.wb / 2);
    let u = px_,
      w = pz_;
    onPath([s], d - t.wb / 2);
    let A = atan2(u - px_, -(w - pz_));
    X = (u + px_) / 2;
    Z = (w + pz_) / 2;
    if (
      fleet.some((o) => o !== ve && hypot(o.x - X, o.z - Z) < 9 + t.hl + o.type.hl) ||
      (!open && seenCar(X, Z, A, t.hl))
    )
      continue;
    // Busse nur auf einer Strasse, durch die ihre Linie fährt
    if (t.bit == 4 && !boardLine(ve, X, Z, A, n > 18)) continue;
    if (ve.ai) releaseTraffic(ve);
    ve.ai = {
      path: [s],
      s: d,
      stuck: 0,
      wait: 0,
      hold: [],
      from: 0,
      to: 0,
      at: 0,
      honk: 0,
      back: 0,
      rub: 0,
      cruise: 0.85 + Math.random() * 0.3,
    };
    ve.v = Math.min(4, s.lim);
    ve.x = X;
    ve.z = Z;
    ve.a = A;
    ve.left = 0;
    extendPath(ve);
    return true;
  }
  return false;
}
export function releaseTraffic(ve) {
  if (!ve.ai) return;
  for (let s of ve.ai.hold) s.spot.busy.splice(s.spot.busy.indexOf(ve), 1);
  ve.ai = null;
}
export function extendPath(ve) {
  let p = ve.ai.path,
    l = -ve.ai.s;
  for (let s of p) l += s.len;
  while (l < AHEAD) {
    let s = p.at(-1),
      o = s.to.filter((o) => o.ok & ve.type.bit);
    if (!o.length) break;
    // Geradeaus etwas häufiger als abbiegen
    let n = o[Math.floor(Math.random() * o.length)];
    if (n.lim < 7 && Math.random() < 0.4) n = o[Math.floor(Math.random() * o.length)];
    if (ve.line && o.length > 1) n = followLine(ve, o);
    p.push(n);
    l += n.len;
  }
}
export function mayCross(ve, s) {
  for (let o of s.spot.busy) if (o !== ve && o.ai && o.ai.hold.some((h) => s.foes.has(h))) return false;
  // Nicht in die Kreuzung fahren, wenn dahinter kein Platz ist
  for (let d = 1; d < ve.type.len + 3; d += 3) {
    onPath([s.next], Math.min(d, s.next.len));
    for (let o of fleet) if (o !== ve && Math.abs(o.v) < 0.6 && rectDistance(o, px_, pz_) < 1.2) return false;
  }
  return true;
}
// Seitlicher Versatz nach links beim Vorbeifahren: von from nach to, ab der Stelle at schräg hinüber
export function sideways(pos, from, to, at) {
  let k = Math.max(0, pos - at) * 0.6;
  return to > from ? Math.min(to, from + k) : Math.max(to, from - k);
}
// Punkt auf dem Weg samt Versatz
export function onLine(ai, pos, from = ai.from, to = ai.to, at = ai.at) {
  onPath(ai.path, pos);
  let o = sideways(pos, from, to, at);
  if (!o) return;
  let X = px_,
    Z = pz_;
  onPath(ai.path, pos + 0.6);
  let dx = px_ - X,
    dz = pz_ - Z;
  if (!dx && !dz) {
    onPath(ai.path, pos - 0.6);
    dx = X - px_;
    dz = Z - pz_;
  }
  let l = hypot(dx, dz) || 1;
  px_ = X + (dz / l) * o;
  pz_ = Z - (dx / l) * o;
}
// Kommt jemand entgegen oder ist schon am Vorbeifahren? Dann warten
export function meeting(ve) {
  let s = sin(ve.a),
    c = cos(ve.a);
  return fleet.some((o) => {
    if (o === ve || !o.ai || Math.hypot(o.x - ve.x, o.z - ve.z) > 38) return false;
    let f = (o.x - ve.x) * s - (o.z - ve.z) * c;
    return f > 0 && s * sin(o.a) + c * cos(o.a) < -0.3 && (o.v > 0.4 || o.ai.to !== 0);
  });
}
export function freeAhead(ve, reach, goal) {
  let ai = ve.ai,
    { hl, hw } = ve.type,
    near = goal === undefined ? 0 : 0.2,
    from = ai.from,
    to = ai.to,
    at = ai.at;
  scanHit = null;
  if (goal !== undefined) {
    from = sideways(ai.s, from, to, at);
    to = goal;
    at = ai.s + hl - 0.3;
  }
  for (let d = hl * 0.55; d < hl + reach; d += 1) {
    onLine(ai, ai.s + d, from, to, at);
    let X = px_,
      Z = pz_;
    if (railAhead(ve, X, Z)) {
      scanHit = 'rail';
      return Math.max(0, d - hl);
    }
    if ((from || to) && gapAt(X, Z) < hw + 0.1) {
      scanHit = 'wall';
      return Math.max(0, d - hl);
    }
    for (let e of fleet) {
      if (e === ve) continue;
      let far = e === game.ride && e.v > 1 ? e.v * 0.6 : 0,
        ex = e.x - X,
        ez = e.z - Z;
      if (ex * ex + ez * ez > 120) continue;
      let side = hw + near + (e.ai && Math.abs(e.v) > 0.3 ? 0.22 : 0.3);
      if (
        rectDistance(e, X, Z) < side ||
        (far && rectDistance(e, X - sin(e.a) * far, Z + cos(e.a) * far) < side)
      ) {
        // Im Stau nicht gegenseitig warten: wer schon hinter meiner Achse liegt, zählt nicht
        if (d < hl && (e.x - ve.x) * sin(ve.a) - (e.z - ve.z) * cos(ve.a) < 0) continue;
        scanHit = e;
        return Math.max(0, d - hl);
      }
    }
    if (!game.drive && hypot(game.x - X, game.z - Z) < hw + near + 0.6) {
      scanHit = 'player';
      return Math.max(0, d - hl);
    }
    for (let p of nearPeople)
      if (
        Math.abs(p.group.position.x - X) < 2.2 &&
        hypot(p.group.position.x - X, p.group.position.z - Z) < hw + 0.5
      ) {
        scanHit = p;
        return Math.max(0, d - hl);
      }
  }
  return reach;
}
export const nearPeople = [];
export function trafficStep(dt) {
  if (!trafficOn || !dt) return;
  if (trafficMade < TRAFFIC_MIX.length && segs.length)
    for (; trafficMade < TRAFFIC_MIX.length; trafficMade++) {
      let ve = addVehicle(TRAFFIC_MIX[trafficMade], trafficMade, -500 - trafficMade * 20, -500, 0);
      enterTraffic(ve, true);
    }
  let jump = hypot(game.x - lastSpot[0], game.z - lastSpot[1]) > 45;
  lastSpot[0] = game.x;
  lastSpot[1] = game.z;
  nearPeople.length = 0;
  for (let p of people) if (p.group.visible) nearPeople.push(p);
  // Verlassene Fahrzeuge bleiben stehen; erst wenn mehrere weit weg stehen, fahren die ältesten wieder mit
  let parked = 0,
    oldest = null;
  for (let ve of fleet)
    if (!ve.ai && ve !== game.ride && ve !== ownCar && ve.left && !ve.front) {
      parked++;
      if (
        hypot(ve.x - game.x, ve.z - game.z) > 120 &&
        (!oldest || ve.left < oldest.left) &&
        !seenCar(ve.x, ve.z, ve.a, ve.type.hl)
      )
        oldest = ve;
    }
  if (parked > 4 && oldest) enterTraffic(oldest, false);
  for (let ve of fleet) {
    if (ve === game.ride || ve === ownCar || ve.left) continue;
    if (!ve.ai) {
      if (jump || Math.random() < dt * 2) enterTraffic(ve, jump);
      continue;
    }
    let l = hypot(ve.x - game.x, ve.z - game.z);
    if (((l > 170 && !seenCar(ve.x, ve.z, ve.a, ve.type.hl)) || l > 300) && enterTraffic(ve, jump)) continue;
    driveTraffic(ve, dt);
  }
  for (let ve of fleet) if (!ve.ai && ve !== game.ride) ve.v = 0;
}
export function driveTraffic(ve, dt) {
  let ai = ve.ai,
    t = ve.type,
    brake = t.key == 'bus' ? 4 : 5.5,
    reach = Math.min(AHEAD - t.hl, ((ve.v * ve.v) / 2 / brake) * 1.5 + 6),
    want = 9 * ai.cruise,
    limit = (d, b = brake * 0.6) => {
      want = Math.min(want, Math.sqrt(2 * b * Math.max(0, d)));
    };
  // Tempo auf diesem Abschnitt und vor den nächsten, dazu Vortritt an Kreuzungen
  let start = -ai.s,
    i = 0;
  for (let s of ai.path) {
    let d = start - t.hl;
    if (start + s.len > -t.hl) {
      if (d <= 0) want = Math.min(want, s.lim * ai.cruise);
      else want = Math.min(want, Math.sqrt(s.lim * s.lim + 2 * brake * 0.5 * d));
    }
    if (!s.lane && i && start + s.len > 0 && !ai.hold.includes(s) && d < reach + 4) {
      if (d <= (ve.v * ve.v) / 2 / brake + 5 && mayCross(ve, s)) {
        ai.hold.push(s);
        s.spot.busy.push(ve);
      } else limit(d - 0.4);
    }
    start += s.len;
    i++;
  }
  if (t.bit == 4) busStops(ve, limit, dt);
  let end = ai.path.at(-1);
  if (end.exit && start < t.hl + 1.5) {
    if (!enterTraffic(ve, false)) limit(start - t.hl);
    if (ve.ai !== ai) return;
  }
  let free = freeAhead(ve, reach),
    foe = scanHit;
  // Streift das Heck beim Abbiegen fast die Spielfigur, gilt sie als Hindernis
  if (ai.rub > 0) {
    ai.rub -= dt;
    if (free > 3) {
      free = Math.min(free, 3);
      foe = 'player';
    }
  }
  // Stehendes Hindernis: auf der linken Seite vorbei, wenn dort frei ist
  let person = foe === 'player' || (foe && foe.limbs),
    blockedBy = person || (foe && foe.type && !foe.ai && Math.abs(foe.v) < 0.2),
    W = person ? 0.5 : blockedBy ? foe.type.hw : 0,
    L = person ? 1 : blockedBy ? foe.type.len : 0;
  if (free < reach) limit(free - (blockedBy && !ai.to ? 3.4 : 1.3));
  let pass = (g) => {
    ai.from = sideways(ai.s, ai.from, ai.to, ai.at);
    ai.to = g;
    ai.at = ai.s + t.hl - 0.3;
    ai.wait = 0;
  };
  if (blockedBy && free < 7 && ve.v < 1) {
    ai.wait += dt;
    if (ai.wait > (person ? 3.5 : 1.5)) {
      ai.wait = 0;
      let q = sideways(ai.s, ai.from, ai.to, ai.at);
      let e = W + t.hw,
        left = foe === 'player' && (game.x - ve.x) * cos(ve.a) + (game.z - ve.z) * sin(ve.a) < -0.3;
      if (!meeting(ve))
        for (let g of left
          ? [q - e - 0.4, q - e * 0.6, q + e + 0.8, q + e + 2]
          : [q + e + 0.8, q + e + 1.5, q - e - 0.7, q + e + 2.4]) {
          let far = Math.min(AHEAD - t.hl, free + L + 9);
          if (Math.abs(g) < 6.5 && freeAhead(ve, far, g) > Math.min(far - 0.1, free + L + 4)) {
            pass(g);
            break;
          }
        }
    }
  } else if (ai.to && ai.s + t.hl > ai.at + Math.abs(ai.to - ai.from) / 0.6) {
    ai.wait += dt;
    if (ai.wait > 0.5) {
      ai.wait = 0.2;
      let far = Math.min(AHEAD - t.hl, t.len + 10);
      if (freeAhead(ve, far, 0) >= far - 0.1) pass(0);
    }
  } else ai.wait = 0;
  ve.v += Math.max(
    -dt * (free < 2 ? 14 : brake * 1.4),
    Math.min(dt * Math.min(3, t.acc * 0.45), want - ve.v),
  );
  if (ve.v < 0.02) ve.v = 0;
  // Hupen, wenn jemand lange im Weg steht
  if (ve.v < 0.3) {
    ai.stuck += dt;
    ai.honk -= dt;
    if (
      ai.stuck > 3 &&
      ai.honk < 0 &&
      free < 4 &&
      (foe === 'player' || (foe === game.ride && game.ride) || (foe && foe.limbs))
    ) {
      ai.honk = 5 + Math.random() * 6;
      honk(ve);
    }
  } else ai.stuck = Math.max(0, ai.stuck - dt * 3);
  if (
    ai.stuck > 12 &&
    (!seenCar(ve.x, ve.z, ve.a, t.hl) || (ai.stuck > 24 && hypot(ve.x - game.x, ve.z - game.z) > 40)) &&
    enterTraffic(ve, false)
  )
    return;
  // Zu nah aufgefahren: ein Stück zurücksetzen und neu ansetzen
  let faced = foe && foe.ai && foe.ai.stuck > 5 && !ai.to && cos(foe.a - ve.a) < -0.3;
  if (
    (blockedBy || faced || (free > 2 && want > 1)) &&
    !ve.v &&
    ai.stuck > 6 &&
    ai.back <= 0 &&
    ai.stuck % 5 < dt
  )
    ai.back = 3;
  if (ai.back > 0) {
    let s = ai.s - dt * 1.1;
    ai.back -= dt * 1.1;
    ai.wait = 0;
    if (s < t.hl + 0.3) ai.back = 0;
    else {
      onLine(ai, s + t.wb / 2);
      let X = px_,
        Z = pz_;
      onLine(ai, s - t.wb / 2);
      let A = atan2(X - px_, -(Z - pz_));
      X = (X + px_) / 2;
      Z = (Z + pz_) / 2;
      if (
        meetsVehicle(ve, X, Z, A, 0.2) ||
        gapAt(X, Z) < t.hw ||
        (!game.drive &&
          rectDistance({ x: X, z: Z, a: A, type: t }, game.x, game.z) <
            Math.min(0.4, rectDistance(ve, game.x, game.z))) ||
        !clearPeople(ve, X, Z, A)
      )
        ai.back = 0;
      else {
        ve.x = X;
        ve.z = Z;
        ve.a = A;
        ai.s = s;
      }
    }
    return;
  }
  if (!ve.v) return;
  let step = ve.v * dt,
    s = ai.s + step;
  onLine(ai, s + t.wb / 2);
  let X = px_,
    Z = pz_;
  onLine(ai, Math.max(0, s - t.wb / 2));
  let A = atan2(X - px_, -(Z - pz_));
  X = (X + px_) / 2;
  Z = (Z + pz_) / 2;
  if ((ai.from || ai.to) && gapAt(X, Z) < t.hw) {
    ve.v = 0;
    return;
  }
  // Nie in ein anderes Fahrzeug, eine Person oder die Spielfigur hinein
  if (!game.drive) {
    let me = (ve.probe ||= { type: t });
    me.x = X;
    me.z = Z;
    me.a = A;
    if (rectDistance(me, game.x, game.z) < Math.min(0.25, rectDistance(ve, game.x, game.z))) {
      ve.v = 0;
      ai.rub = 5;
      return;
    }
  }
  let o = meetsVehicle(ve, X, Z, A, 0.06);
  if (o && !rectsMeet(ve.x, ve.z, ve.a, t.hl, t.hw, o, 0.05)) {
    ve.v = 0;
    return;
  }
  if (!clearPeople(ve, X, Z, A)) {
    ve.v = 0;
    return;
  }
  ve.x = X;
  ve.z = Z;
  ve.a = A;
  ai.s = s;
  // Hinter dem Heck liegende Abschnitte ablegen; Kreuzung freigeben
  while (ai.path.length > 1 && ai.s - t.rear - 0.5 > ai.path[0].len) {
    let p = ai.path.shift();
    ai.s -= p.len;
    ai.at -= p.len;
    let k = ai.hold.indexOf(p);
    if (k >= 0) {
      ai.hold.splice(k, 1);
      p.spot.busy.splice(p.spot.busy.indexOf(ve), 1);
    }
  }
  extendPath(ve);
}
export function setup() {
  {
    let { w, h, s } = GAP,
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    let g = c.getContext('2d', { willReadFrequently: true });
    g.scale(1 / s, 1 / s);
    g.translate(-GAP.x, -GAP.z);
    for (let p of blocks) {
      g.beginPath();
      for (let q of p) g.lineTo(q[0], q[1]);
      g.closePath();
      g.fill();
    }
    for (let [u, v, k] of [...collisions, ...MONUMENTS]) {
      g.beginPath();
      g.arc(u, v, Math.max(k, 0.3), 0, 7);
      g.fill();
    }
    let px = g.getImageData(0, 0, w, h).data,
      d = (GAP.d = new Float32Array(w * h));
    for (let j = 0, n = 0; j < h; j++)
      for (let i = 0; i < w; i++, n++) {
        let X = GAP.x + (i + 0.25) * s,
          Z = GAP.z + (j + 0.25) * s;
        d[n] =
          px[n * 4 + 3] > 60 ||
          footprint(X, Z) ||
          footprint(X + 0.25, Z) ||
          footprint(X, Z + 0.25) ||
          footprint(X + 0.25, Z + 0.25)
            ? 0
            : 1e4;
      }
    let q = Math.SQRT2;
    for (let pass of [1, -1]) {
      let from = pass > 0 ? 0 : w * h - 1;
      for (let n = from; n >= 0 && n < w * h; n += pass) {
        let i = n % w,
          b = d[n];
        if (i > 0 && i < w - 1) {
          let m = n - pass * w;
          if (m >= 0 && m < w * h) b = Math.min(b, d[m] + 1, d[m - 1] + q, d[m + 1] + q);
          b = Math.min(b, d[n - pass] + 1);
        }
        d[n] = b;
      }
    }
    for (let n = 0; n < d.length; n++) d[n] = Math.max(0, d[n] * s - 0.25);
  }
  px_ = 0;
  pz_ = 0;
  buildStreets();
  TRAFFIC_MIX = !DETAIL.big
    ? ['klein', 'gelenk', 'van', 'klein', 'klein', 'bus', 'klein']
    : [
        'klein',
        'gelenk',
        'van',
        'klein',
        'klein',
        'bus',
        'klein',
        'doppel',
        'klein',
        'van',
        'klein',
        'post',
        'klein',
      ];
  lastSpot = [game.x, game.z];
  trafficMade = 0;
  scanHit = null;
}
