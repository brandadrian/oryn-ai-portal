// SANGAL ONE · Linienbusse: Linie und Zielanzeige, Haltestellen, Gelenke, Mitfahren
// Die Linien kommen aus bus-data.js; gefahren wird mit driveTraffic (traffic.js)
import * as T from 'three';
import { game } from '../core/state.js';
import { BUS_LINES, BUS_STOPS } from './bus-data.js';
import { C, S, atan2, cos, hypot, sin, sky, tex } from '../core/renderer.js';
import {
  BUS_LOOKS,
  PLATES,
  bodies,
  busBody,
  fleet,
  lookOf,
  nearVehicle,
  paintwork,
  rectDistance,
  say,
  stepOut,
  toggleRide,
} from './vehicles.js';
import { hero, shadow } from '../people/people.js';
import { AHEAD, driveTraffic, extendPath, onPath, px_, pz_, releaseTraffic, segs } from './traffic.js';
import { sfxDoor } from '../audio/sound.js';
import { lastLook } from '../ui/input.js';
import { leafClear } from '../city/trees.js';

export let fitBus, pullTails, foldBellows, boardLine, followLine, busStops, busLines, forceLine;
export const BUS_KINDS = {
  doppel: ['1', '2', '3', '4'],
  gelenk: ['1', '2', '5', '6', '7', '8'],
  bus: ['7', '8', '9', '10', '11', '12'],
  post: ['120', '121', '180', '200', '210', '242'],
};
export function setup() {
  game.passenger = null;
  game.busInside = false;
  {
    // Linien entpacken: Weg x,z mit Strecke at, Haltestellen mit ihrer Stelle auf dem Weg
    const lines = BUS_LINES.map(([ref, dest, colour, stops, d]) => {
      let L = { ref, dest, colour, x: [d[0]], z: [d[1]], at: [0] };
      for (let i = 2; i < d.length; i += 2) {
        let n = L.x.length - 1;
        L.x.push(L.x[n] + d[i]);
        L.z.push(L.z[n] + d[i + 1]);
        L.at.push(L.at[n] + hypot(d[i], d[i + 1]));
      }
      let from = 0;
      L.stops = stops.map((k) => {
        let [name, X, Z] = BUS_STOPS[k],
          p = spotOn(L, X, Z, null, from, 1e5);
        from = p.s;
        return { name, x: X, z: Z, s: p.s };
      });
      return L;
    });
    // Nächste Stelle der Linie zu (X,Z), auf Wunsch nur in Fahrtrichtung A und ab der Strecke from
    function spotOn(L, X, Z, A = null, from = -1, reach = 1e5) {
      let best = { d: 1e9, s: 0 },
        { x: u, z: w, at } = L,
        s = A === null ? 0 : sin(A),
        c = A === null ? 0 : cos(A);
      for (let i = 1; i < u.length; i++) {
        if (at[i] < from || at[i - 1] > from + reach) continue;
        let a = u[i] - u[i - 1],
          b = w[i] - w[i - 1],
          l = at[i] - at[i - 1];
        if (!l || (A !== null && a * s - b * c < l * 0.55)) continue;
        let k = Math.max(0, Math.min(1, ((X - u[i - 1]) * a + (Z - w[i - 1]) * b) / (l * l))),
          d = hypot(u[i - 1] + a * k - X, w[i - 1] + b * k - Z);
        if (d < best.d) best = { d, s: at[i - 1] + l * k };
      }
      return best;
    }

    // ---------- Anzeigen und Schriften ----------
    // Ein Bild je Bus: oben Linie und Ziel, darunter die Anschriften und die Kontrollschilder
    function paintSigns(ve) {
      let c = ve.sign.map.image,
        g = c.getContext('2d'),
        f = (x, y, w, h, col) => {
          g.fillStyle = col;
          g.fillRect(x, y, w, h);
        },
        post = ve.type.kind == 'post',
        led = post || ve.type.kind == 'bus' ? '#ffab3d' : '#f2f7ee',
        L = ve.line;
      g.clearRect(0, 0, 1024, 512);
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      f(0, 0, 1024, 126, '#0b0e10');
      g.font = 'bold 92px Arial Narrow,Arial';
      g.fillStyle = led;
      let num = L ? L.ref : '',
        text = L ? L.dest : post ? 'PostAuto' : 'Dienstfahrt',
        u = num ? 40 + g.measureText(num).width + 34 : 24;
      g.fillText(num, 26, 68);
      g.font = 'bold 78px Arial Narrow,Arial';
      g.fillText(text, u, 68, 752 - u);
      g.textAlign = 'center';
      g.font = 'bold 108px Arial Narrow,Arial';
      g.fillText(num, 896, 68, 230);
      g.textAlign = 'left';
      let brand = (x, a, b) => {
        g.font = '600 76px Arial Narrow,Arial';
        if (post) {
          g.fillStyle = a;
          g.fillText('PostAuto', x + 8, 192, 480);
          return;
        }
        g.fillStyle = a;
        g.fillText('st.galler', x + 8, 192);
        g.fillStyle = b;
        g.fillText('bus', x + 8 + g.measureText('st.galler').width, 192);
      };
      brand(0, post ? '#fcc200' : '#26292b', '#dc232b');
      brand(512, post ? '#1b2024' : '#f4f4f1', '#f4f4f1');
      g.fillStyle = '#f4f4f1';
      g.font = 'bold 92px Arial';
      if (!post) g.fillText('VBSG', 8, 322);
      g.fillStyle = '#3a3d40';
      g.font = 'bold 60px Arial';
      g.fillText(ve.number, 300, 322);
      let i = ve.plate % PLATES;
      g.drawImage(paintwork.map.image, (i % 2) * 512, (i >> 1) * 64, 512, 64, 0, 448, 512, 64);
      ve.sign.map.needsUpdate = true;
    }
    // Kleine Tafeln über der Karosserie: [Ecken links unten, rechts unten, rechts oben, links oben, Ausschnitt im Bild]
    function cards(list) {
      let p = [],
        u = [];
      for (let [a, b, c, d, [l, t, r, o]] of list) {
        l /= 1024;
        r /= 1024;
        t = 1 - t / 512;
        o = 1 - o / 512;
        for (let [q, s, e] of [
          [a, l, o],
          [b, r, o],
          [c, r, t],
          [a, l, o],
          [c, r, t],
          [d, l, t],
        ]) {
          p.push(...q);
          u.push(s, e);
        }
      }
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
      g.computeVertexNormals();
      return g;
    }
    const DEST = [0, 0, 768, 126],
      NUMBER = [768, 0, 1024, 126],
      BRAND = [0, 130, 512, 254],
      PALE = [512, 130, 1024, 254],
      NAME = [0, 262, 280, 382],
      FLEET = [290, 272, 480, 372];
    const cardSets = {};
    function cardSet(t, part) {
      return (cardSets[t.kind + part] ||= (() => {
        let { hl } = t,
          w = 1.25,
          out = [],
          hess = lookOf(t) === BUS_LOOKS.hess,
          man = t.kind == 'bus',
          side = (s, z, y, l, h, uv, e = 0.028) => {
            let a = z + (s * l) / 2,
              b = z - (s * l) / 2;
            out.push([
              [s * (w + e), y - h / 2, a],
              [s * (w + e), y - h / 2, b],
              [s * (w + e - 0.01), y + h / 2, b],
              [s * (w + e - 0.01), y + h / 2, a],
              uv,
            ]);
          };
        if (!part) {
          let y0 = hess ? 2.42 : 2.56,
            y1 = hess ? 2.76 : 2.88,
            Z = (y) => -hl - 0.03 + (hess ? 0.04 + (y - 1.36) * 0.13 * 0.86 : 0.05 + (y - 1.3) * 0.068);
          out.push(
            [[1, y0, Z(y0)], [-1, y0, Z(y0)], [-1, y1, Z(y1)], [1, y1, Z(y1)], DEST],
            [
              [0.38, 1.13, -hl - 0.03],
              [-0.38, 1.13, -hl - 0.03],
              [-0.38, 1.3, -hl - 0.01],
              [0.38, 1.3, -hl - 0.01],
              PALE,
            ],
          );
          let py = hess ? 0.5 : 0.5;
          out.push([
            [0.2, py - 0.055, -hl - 0.05],
            [-0.2, py - 0.055, -hl - 0.05],
            [-0.2, py + 0.055, -hl - 0.05],
            [0.2, py + 0.055, -hl - 0.05],
            [294, 449, 506, 511],
          ]);
          for (let s of [-1, 1]) {
            side(s, -hl + 3.75, hess ? 2.24 : 2.42, 1.5, 0.25, DEST, 0.005);
            if (t.kind == 'post') side(s, -hl + (s > 0 ? 7.1 : 5.6), 1.5, 1.9, 0.46, BRAND);
            else {
              side(s, -hl + (s > 0 ? 7.1 : hess ? 7.1 : 5.4), 0.76, 1.55, 0.375, BRAND);
              side(s, -hl + (s > 0 ? 3.85 : 1.55), hess ? 1.17 : 1.14, 0.62, 0.265, NAME);
            }
            side(s, -hl + (s > 0 ? 3.7 : 1.5), 0.76, 0.34, 0.18, FLEET);
          }
        } else for (let s of [-1, 1]) side(s, s > 0 ? 0.9 : -hl + 1.3, 2.24, 1.5, 0.25, DEST, 0.005);
        if (part == (t.tails?.length || 0)) {
          let z = hl + 0.068;
          out.push(
            [[-0.9, 2.34, z], [-0.36, 2.34, z], [-0.36, 2.62, z], [-0.9, 2.62, z], NUMBER],
            [
              [-0.1, 1.33, z],
              [0.9, 1.33, z],
              [0.9, 1.49, z],
              [-0.1, 1.49, z],
              [512, 140, 1024, 244],
            ],
            [
              [-0.25, 0.62, z + 0.02],
              [0.25, 0.62, z + 0.02],
              [0.25, 0.73, z + 0.02],
              [-0.25, 0.73, z + 0.02],
              [0, 449, 290, 511],
            ],
          );
        }
        return cards(out);
      })());
    }
    // Bus ausrüsten: Anzeigen und die Teile hinter den Gelenken
    let busCount = 0;
    fitBus = (ve) => {
      let t = ve.type,
        n = busCount++;
      ve.line = null;
      ve.plate = n * 3 + 1;
      if ([2, 4].includes(ve.plate % 5)) ve.plate++;
      ve.number = String({ doppel: 131, gelenk: 104, bus: 218, post: 0 }[t.kind] + n || '');
      ve.sign = new T.MeshBasicMaterial({
        map: tex(1024, 512, () => {}, true),
        transparent: true,
        depthWrite: false,
      });
      ve.group.add(new T.Mesh(cardSet(t, 0), ve.sign));
      paintSigns(ve);
      if (!t.tails) return;
      ve.tails = t.tails.map(([len, axle], i) => {
        let type = { ...t, len, hl: len / 2, rear: len / 2, wb: 3.4, part: i + 1, axle, tails: t.tails },
          group = new T.Group();
        S.add(group);
        group.add(
          new T.Mesh((bodies[t.kind + (i + 1)] ||= busBody(type, i + 1)), paintwork),
          new T.Mesh(cardSet(type, i + 1), ve.sign),
        );
        shadow(group, t.wid * 1.7, len * 1.25);
        let folds = new T.InstancedMesh(FOLD, foldMat, FOLDS);
        folds.frustumCulled = false;
        S.add(folds);
        // Gehört zum vorderen Wagenteil: gleiche Fahrt, kein eigener Verkehr
        let q = {
          type,
          group,
          folds,
          front: ve,
          x: ve.x,
          z: ve.z,
          a: ve.a,
          v: 0,
          left: 1,
          hx: 1e9,
          hz: 0,
          ax: 0,
          az: 0,
          get ai() {
            return ve.ai;
          },
        };
        fleet.push(q);
        return q;
      });
    };

    // ---------- Gelenke ----------
    const JOINT = 0.65,
      FOLDS = 11,
      foldMat = new T.MeshStandardMaterial({ color: 0x84868a, roughness: 0.9 }),
      FOLD = new T.BoxGeometry(2.4, 2.72, 0.1);
    // Jeder Wagenteil wird an seinem Gelenk gezogen, die Achse läuft nach
    pullTails = (ve) => {
      let p = ve;
      for (let q of ve.tails) {
        let X = p.x - sin(p.a) * (p.type.hl + JOINT),
          Z = p.z + cos(p.a) * (p.type.hl + JOINT),
          { axle } = q.type;
        if (hypot(X - q.hx, Z - q.hz) > 4) q.a = p.a;
        else {
          let A = atan2(X - q.ax, -(Z - q.az)),
            b = atan2(sin(A - p.a), cos(A - p.a));
          q.a = p.a + Math.max(-0.95, Math.min(0.95, b));
        }
        q.hx = X;
        q.hz = Z;
        q.ax = X - sin(q.a) * axle;
        q.az = Z + cos(q.a) * axle;
        q.x = X - sin(q.a) * (JOINT + q.type.hl);
        q.z = Z + cos(q.a) * (JOINT + q.type.hl);
        q.v = ve.v;
        p = q;
      }
    };
    const A = new T.Vector3(),
      B = new T.Vector3(),
      P = new T.Vector3(),
      qa = new T.Quaternion(),
      M = new T.Matrix4(),
      SIZE = new T.Vector3();
    foldBellows = () => {
      for (let q of fleet) {
        if (!q.folds) continue;
        let p = q.front.tails[q.type.part - 2] || q.front;
        q.folds.visible = q.group.visible && p.group.visible;
        if (!q.folds.visible) continue;
        A.set(0, 1.72, p.type.hl).applyEuler(p.group.rotation).add(p.group.position);
        B.set(0, 1.72, -q.type.hl).applyEuler(q.group.rotation).add(q.group.position);
        // Die Mitte liegt auf dem Gelenk, die Falten fächern sich dazwischen auf
        P.set(0, 1.72, p.type.hl + JOINT)
          .applyEuler(p.group.rotation)
          .add(p.group.position);
        for (let i = 0; i < FOLDS; i++) {
          let k = (i + 0.5) / FOLDS,
            u = (1 - k) * (1 - k),
            m = 2 * k * (1 - k),
            w = k * k;
          qa.slerpQuaternions(p.group.quaternion, q.group.quaternion, k);
          SIZE.setScalar(i % 2 ? 0.955 : 1);
          SIZE.z = i % 2 ? 1.6 : 1;
          M.compose(
            new T.Vector3(
              A.x * u + P.x * m + B.x * w,
              A.y * u + P.y * m + B.y * w,
              A.z * u + P.z * m + B.z * w,
            ),
            qa,
            SIZE,
          );
          q.folds.setMatrixAt(i, M);
        }
        q.folds.instanceMatrix.needsUpdate = true;
      }
    };

    // ---------- Linie und Weg ----------
    function setLine(ve, L, s = 0) {
      if (ve.line?.L !== L || !L) {
        ve.line = L ? { L, ref: L.ref, dest: L.dest } : null;
        paintSigns(ve);
      }
      if (L) Object.assign(ve.line, { s, served: null, wait: 0, look: 0, rem: null, lost: 0, astray: false });
    }
    // Eine Linie wählen, die hier in dieser Richtung fährt; sonst ist es die falsche Strasse für einen Bus
    boardLine = (ve, X, Z, A, any) => {
      let fit = lines
        .filter((L) => BUS_KINDS[ve.type.kind].includes(L.ref))
        .map((L) => [L, spotOn(L, X, Z, A)])
        .filter(([, p]) => p.d < 9);
      if (!fit.length && ve.type.kind != 'post')
        fit = lines
          .filter((L) => !BUS_KINDS.post.includes(L.ref))
          .map((L) => [L, spotOn(L, X, Z, A)])
          .filter(([, p]) => p.d < 9);
      if (!fit.length) {
        if (!any) return false;
        setLine(ve, null);
        return true;
      }
      let [L, p] = fit[Math.floor(Math.random() * fit.length)];
      setLine(ve, L, p.s);
      return true;
    };
    // An der Kreuzung der Linie folgen; wo das nicht geht, so nah wie möglich an ihr bleiben
    followLine = (ve, o) => {
      let best = null,
        min = Infinity,
        b = ve.line;
      for (let s of o) {
        let e = s.next || s,
          i = e.n >> 1,
          j = Math.min(e.n - 1, i + 1),
          p = spotOn(b.L, e.x[i], e.z[i], atan2(e.x[j] - e.x[i], -(e.z[j] - e.z[i])), b.s - 30, 400),
          d = p.d;
        if (p.d > 500) {
          let m = e.n - 1;
          d = 60 + spotOn(b.L, e.x[m], e.z[m], null, b.s - 30, 600).d;
        }
        if (d < min) {
          min = d;
          best = s;
        }
      }
      return best;
    };
    // Die nächste Haltestelle ab der Front des Busses
    const nextStop = (ve) => {
      let b = ve.line;
      return b && b.L.stops.find((h) => h !== b.served && h.s > b.s + ve.type.hl - 9);
    };
    // Steht der Bus auf einer Spur und nicht mitten auf einer Kreuzung?
    const onLane = (ve) => {
      let d = -ve.ai.s;
      for (let s of ve.ai.path) {
        d += s.len;
        if (d > 0) return s.lane;
      }
      return true;
    };
    // Bremst vor Haltestellen und wartet dort; limit ist die Bremse aus driveTraffic
    busStops = (ve, limit, dt) => {
      let b = ve.line,
        ai = ve.ai,
        { hl } = ve.type;
      if (ve === game.passenger && ve.off && !(ve.skip > 0) && onLane(ve)) {
        limit(0);
        return;
      }
      if (!b) {
        ve.seek = (ve.seek || 0) - dt;
        if (ve.seek < 0) {
          ve.seek = 3;
          boardLine(ve, ve.x, ve.z, ve.a, false);
        }
        return;
      }
      if (b.wait > 0) {
        b.wait -= dt;
        ai.stuck = 0;
        limit(0);
        return;
      }
      b.look -= dt;
      if (b.rem !== null) b.rem -= ve.v * dt;
      if (b.look <= 0) {
        b.look = 0.35;
        let p = spotOn(b.L, ve.x, ve.z, ve.a, b.s - 40, 300);
        if (p.d < 30) b.s = p.s;
        else {
          p = spotOn(b.L, ve.x, ve.z, ve.a);
          if (p.d < 12) b.s = p.s;
        }
        // Am Ende der Linie oder nach einer Umleitung als andere Linie weiter, die hier fährt
        b.lost = p.d > 14 ? b.lost + 0.35 : 0;
        if (b.lost > 6 || b.L.at.at(-1) - b.s < hl + 6) {
          let was = b.L;
          if (boardLine(ve, ve.x, ve.z, ve.a, false) && ve.line.L !== was) {
            if (ve === game.passenger)
              say('Der Bus fährt weiter als Linie ' + ve.line.ref + ' nach ' + ve.line.dest);
            return;
          }
          // Fern der Linie: als Fahrgast heisst es Umleitung, sonst wird der Bus ausser Sicht neu eingesetzt (stuck, siehe traffic.js)
          b.astray = b.lost > 6;
          b.lost = 0;
        } else if (p.d <= 14) b.astray = false;
        if (b.astray && ve !== game.passenger) ai.stuck = Math.max(ai.stuck, 13);
        let h = nextStop(ve);
        b.rem = null;
        if (h && hypot(h.x - ve.x, h.z - ve.z) < AHEAD + hl) {
          let min = 13;
          for (let d = hl - 4; d < AHEAD; d += 1) {
            onPath(ai.path, ai.s + d);
            let q = hypot(h.x - px_, h.z - pz_);
            if (q < min) {
              min = q;
              b.rem = d - hl;
            }
          }
          b.stop = h;
        }
      }
      if (b.rem === null || b.rem < -4) return;
      limit(b.rem);
      // Steht der Bus knapp davor (auch hinter einem anderen Fahrzeug), öffnet er die Türen
      if (ve.v < 0.2 && (b.rem < 1.2 || (b.rem < 11 && ai.stuck > 2))) {
        b.served = b.stop;
        b.rem = null;
        b.wait = 5 + Math.random() * 2;
        if (!game.drive && rectDistance(ve, game.x, game.z) < 14) b.wait += 5;
        if (ve === game.passenger) chime();
      }
    };

    // ---------- Mitfahren ----------
    const box = document.createElement('div');
    box.id = 'busLine';
    box.hidden = true;
    box.innerHTML = '<b></b><span></span><small></small>';
    document.body.append(box);
    const [tag, goal, next] = box.children;
    function show(a, b, c, colour) {
      let k = a + b + c;
      if (box.shown == k) return;
      box.shown = k;
      tag.textContent = a;
      tag.style.background = colour || '#dc232b';
      tag.hidden = !a;
      goal.textContent = b;
      next.textContent = c;
    }
    function chime() {
      if (typeof sfxDoor === 'function') sfxDoor();
    }
    const root = document.documentElement.classList;
    game.boardBus = (ve) => {
      game.passenger = game.ride = ve;
      game.drive = true;
      game.busInside = false;
      game.x = ve.x;
      game.z = ve.z;
      game.a = ve.a;
      game.v = ve.v;
      game.slide = game.steerNow = 0;
      game.pitch = -0.24;
      game.carLook = 0;
      ve.left = 0;
      ve.edge = 0;
      ve.off = false;
      ve.skip = 0;
      if (ve.line) ve.line.wait = Math.max(ve.line.wait, 1.5);
      say(ve.line ? 'Linie ' + ve.line.ref + ' nach ' + ve.line.dest : 'Mitfahrt im ' + ve.type.name);
      chime();
    };
    game.askOff = () => {
      let ve = game.passenger;
      if (Math.abs(ve.v) < 0.3) getOff();
      else {
        ve.off = true;
        say('Der Bus hält an');
      }
    };
    // Aussteigen: durch die vordere oder mittlere Türe rechts, sonst wo Platz ist
    function getOff() {
      let ve = game.passenger,
        b = ve.line,
        { hl, hw } = ve.type,
        r = hw + 0.75,
        spots = [
          [hl - 1.55, r],
          [hl - 5.6, r],
          [hl - 3, r],
          [-hl + 0.5, r],
          [hl - 1.55, r + 0.9],
          [hl - 5.6, r + 0.9],
          [hl + 0.9, 0.6],
          [hl - 1.55, -r],
          [0, -r],
        ];
      game.passenger = game.ride = null;
      game.drive = false;
      let ok = stepOut(spots);
      ve.off = false;
      // Kein freier Boden: ein Stück weiter noch einmal versuchen
      if (!ok) {
        game.passenger = game.ride = ve;
        game.drive = true;
        ve.off = true;
        ve.skip = 14;
        say('Hier ist kein Platz, der Bus hält weiter vorne');
        return;
      }
      if (b) b.wait = Math.max(b.wait, 3);
      game.slide = game.steerNow = game.v = 0;
      game.pitch = 0;
      game.busInside = false;
      game.keys = {};
      say('Ausgestiegen');
      chime();
    }
    // Am Rand des Strassennetzes wendet der Bus und fährt die Linie zurück, möglichst auf der Strasse der Gegenrichtung
    function turnBack(ve) {
      let e = ve.ai.path.at(-1),
        m = e.n - 1,
        best = null,
        min = 1e3,
        old = ve.line?.L,
        home = old && lines.find((L) => L.ref == old.ref && L !== old);
      for (let s of segs)
        if (s.lane && s.ok & 4 && !s.exit && s.len > ve.type.hl * 2 + 4) {
          let d = hypot(s.x[0] - e.x[m], s.z[0] - e.z[m]);
          if (d > 160) continue;
          let i = s.n >> 1;
          if (home && spotOn(home, s.x[i], s.z[i], atan2(s.x[i + 1] - s.x[i], -(s.z[i + 1] - s.z[i]))).d > 9)
            d += 200;
          if (
            d < min &&
            !fleet.some((o) => o !== ve && o.front !== ve && hypot(o.x - s.x[0], o.z - s.z[0]) < 18)
          ) {
            min = d;
            best = s;
          }
        }
      if (!best) return false;
      releaseTraffic(ve);
      let t = ve.type,
        s = t.hl + 1;
      onPath([best], s + t.wb / 2);
      let X = px_,
        Z = pz_;
      onPath([best], s - t.wb / 2);
      ve.a = atan2(X - px_, -(Z - pz_));
      ve.x = (X + px_) / 2;
      ve.z = (Z + pz_) / 2;
      ve.v = 0;
      ve.ai = {
        path: [best],
        s,
        stuck: 0,
        wait: 0,
        hold: [],
        from: 0,
        to: 0,
        at: 0,
        honk: 0,
        back: 0,
        rub: 0,
        cruise: 1,
      };
      let back = home && spotOn(home, ve.x, ve.z, ve.a);
      if (back && back.d < 12) setLine(ve, home, back.s);
      else boardLine(ve, ve.x, ve.z, ve.a, true);
      extendPath(ve);
      box.classList.add('turn');
      setTimeout(() => box.classList.remove('turn'), 900);
      say('Der Bus wendet' + (ve.line ? ' · ' + ve.line.ref + ' nach ' + ve.line.dest : ''));
      return true;
    }
    game.rideAlong = (dt) => {
      let ve = game.passenger;
      if (!dt) return;
      if (!ve.ai) {
        game.passenger = null;
        return;
      }
      driveTraffic(ve, dt);
      let b = ve.line,
        end = ve.ai.path.at(-1),
        left = -ve.ai.s;
      for (let s of ve.ai.path) left += s.len;
      if (end.exit && left < ve.type.hl + 4 && ve.v < 0.3) {
        ve.edge += dt;
        if (ve.edge > 3 && turnBack(ve)) ve.edge = 0;
      } else ve.edge = 0;
      game.x = ve.x;
      game.z = ve.z;
      game.a = ve.a;
      game.v = ve.v;
      if (ve.skip > 0) ve.skip -= Math.abs(ve.v) * dt;
      else if (ve.off && ve.v < 0.05) getOff();
    };
    game.insideCamera = () => {
      let t = game.ride.type;
      game.carLook = Math.max(-1.5, Math.min(1.5, game.carLook));
      if (Math.abs(game.v) > 1 && performance.now() - lastLook > 1500) game.carLook *= 0.96;
      C.position.set(0.25, 2.12, -t.hl - 0.12);
      game.ride.group.updateMatrixWorld();
      game.ride.group.localToWorld(C.position);
      C.rotation.set(
        Math.max(-0.7, Math.min(0.5, game.pitch + 0.16)) + game.ride.group.rotation.x,
        -(game.a + game.carLook),
        0,
        'YXZ',
      );
      sky.position.copy(C.position);
      leafClear.value = 1;
      hero.group.visible = false;
      game.camDistance = 0;
      game.camHeading = game.a;
    };
    const nearBus = () => {
      if (game.drive || !document.getElementById('big').hidden) return null;
      let ve = nearVehicle();
      return ve && ve.type.bit == 4 && ve.ai ? ve : null;
    };
    // F: neben dem Bus selber ans Steuer, als Fahrgast die Ansicht wechseln
    game.secondRide = () => {
      if (game.passenger) {
        game.busInside = !game.busInside;
        game.pitch = game.busInside ? -0.1 : -0.24;
        game.carLook = 0;
      } else if (nearBus()) toggleRide(true);
    };
    game.busHelp = () =>
      game.passenger
        ? '<strong>E</strong>　Aussteigen　　<strong>F</strong>　' +
          (game.busInside ? 'Ansicht von aussen' : 'Ansicht von vorne')
        : nearBus()
          ? '<strong>E</strong>　Mitfahren　　<strong>F</strong>　Selber fahren'
          : '';
    game.busButtons = (e, f) => {
      let near = nearBus(),
        on = !!(game.passenger || near);
      f.style.display = on ? 'block' : 'none';
      if (game.passenger) f.textContent = 'An­sicht';
      else if (near) {
        e.textContent = 'Mit­fahren';
        f.textContent = 'Selber fahren';
      }
    };
    // Kleine Anzeige: als Fahrgast und neben einem Bus
    setInterval(() => {
      let ve = game.passenger || nearBus();
      root.toggle('riding', !!game.passenger);
      box.hidden = !ve || !document.getElementById('big').hidden;
      if (box.hidden) return;
      let b = ve.line;
      if (!b) {
        show('', ve.type.name, 'Dienstfahrt, kein Halt');
        return;
      }
      let h = (b.wait > 0 && b.served) || nextStop(ve);
      show(
        b.ref,
        b.dest,
        ve.off
          ? 'Hält zum Aussteigen'
          : b.astray
            ? 'Umleitung'
            : !h
              ? 'Endstation'
              : b.wait > 0 && b.served
                ? 'Haltestelle ' + h.name
                : 'Nächster Halt: ' + h.name,
        b.L.colour,
      );
    }, 250);
    busLines = lines;
    forceLine = setLine;
  }
}
