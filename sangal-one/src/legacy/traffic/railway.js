// SANGAL ONE · Appenzeller Bahn: Gleis, Fahrleitung, Haltestellen und die Züge der Linien S21 und S22 nach Fahrplan, Mitfahren mit E
// Gleise und Haltestellen stehen in railway-data.js. Jeder Zug fährt nach der Uhr; gezeichnet und gebremst wird nur, was in der Nähe ist
import * as T from 'three';
import { game } from '../core/state.js';
import { VIEW, coreParts, districts, inCore, inRing, tileHeight, tileKey } from '../city/districts.js';
import { C, PI, S, atan2, cos, hypot, sin, sky, tex } from '../core/renderer.js';
import { content } from '../core/loaded-data.js';
import { drawCar } from '../../world/vehicles/train-car';
import { FRONT, createTrainSigns, drawOpenDoor } from '../../world/vehicles/train-signs';
import { PARTS, GREY } from '../../world/vehicles/train-model';
import { createCards } from '../../world/vehicles/picture-cards';
import { createRailNetwork } from '../../domain/transit/rail-network';
import { cellKey } from '../../domain/transit/track-pairs';
import {
  boardingRefusal,
  isLastStop,
  isTrainComing,
  platformSide,
  tripIdentity,
} from '../../domain/transit/rail-rules';
import { tripState } from '../../domain/transit/timetable';
import { nearestIndex, trackAlong, trackBeside, trackSpot } from '../../domain/transit/track';
import { DETAIL } from '../core/quality/levels.js';
import {
  LAMP,
  bodywork,
  fleet,
  nearVehicle,
  ownCar,
  paintwork,
  poseFree,
  rectDistance,
  say,
} from './vehicles.js';
import { hero, people, shadow } from '../people/people.js';
import { addStrip, feet, levelReset } from '../city/decks.js';
import { enterTraffic, releaseTraffic, seenCar } from './traffic.js';
import { clearPeople } from '../people/reactions.js';
import { audio, nearness, noiseLoop, playing, sfxBus, sfxDoor, tone } from '../audio/sound.js';
import { hit } from '../people/player.js';
import { collisions, leafClear } from '../city/trees.js';
import { lastLook } from '../ui/input.js';
import { ROAD_STYLE, paintHooks, tileHooks, withGrit } from '../city/district-build.js';
import { footprint } from '../city/terrain.js';
import { lineGap } from './district-life.js';

export let onRails, railwayStep, railAhead, railway;
export function setup() {
  {
    const service = content.rail.service,
      said = (r) => service.texts.ride.replace('{ref}', r.ref).replace('{destination}', r.dest),
      LEN = service.train.length,
      HALF = 1.2,
      DWELL = service.train.dwell,
      WIRE = 5.5,
      NEAR = Math.min(420, VIEW.load * 0.95);
    const net = createRailNetwork(content.rail, { isInTown: inCore, groundAt: (x, z) => game.ground(x, z) });
    // The drawing code below still reads the tracks with the old field names
    const LINES = net.tracks.map((track) => ({ ...track, n: track.count })),
      [EAST, WEST] = LINES,
      { twin, single } = net.pair,
      SINGLES = net.sections,
      CELLS = net.cells,
      cell = cellKey,
      spot = trackSpot,
      along = trackAlong,
      beside = trackBeside,
      nearest = (L, X, Z, a, b) => nearestIndex(L, { x: X, z: Z }, a, b);
    onRails = net.isOnRails;

    // ---------- Fahrplan ----------
    const STOPS = net.stops.map((stop, i) => ({
        name: stop.name,
        outer: content.rail.stops[i].outer,
        kind: content.rail.stops[i].kind,
        at: stop.at,
      })),
      PERIOD = net.schedule.period,
      START = net.schedule.start,
      pause = net.schedule.pauses,
      halted = new Map(),
      // Stops in the old shape: h is the stop, s the point where the tail stands
      oldHalt = (halt) => {
        if (!halt) return null;
        if (!halted.has(halt))
          halted.set(halt, { h: STOPS.find((h) => h.name == halt.stop.name), s: halt.at });
        return halted.get(halt);
      },
      PLAN = net.schedule.plans.map((plan) => ({
        v: plan.speed,
        halts: plan.halts.map(oldHalt),
        arrive: plan.arrive,
        leave: plan.leave,
        total: plan.total,
      })),
      scratch = { at: 0, speed: 0, halt: null, rest: 0 };
    // Stelle und Tempo zu einer Fahrzeit
    function atTime(d, tau, o) {
      tripState(net.schedule.plans[d], tau, scratch);
      o.s = scratch.at;
      o.v = scratch.speed;
      o.halt = oldHalt(scratch.halt);
      o.rest = scratch.rest;
    }

    // ---------- Züge ----------
    const NAMES = service.unitNames;
    const shapes = {},
      clear = new T.MeshStandardMaterial({
        color: 0x26343c,
        transparent: true,
        opacity: 0.74,
        roughness: 0.15,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      dark = new T.MeshStandardMaterial({ color: 0x26323a, roughness: 0.25, side: T.DoubleSide }),
      FAR = DETAIL.big ? 90 : 0;
    function carShape(part, tail, yellow) {
      return (shapes[part + '|' + tail + yellow] ||= (() => {
        let b = bodywork(),
          g = bodywork();
        drawCar({ part, tail, yellow, detailed: DETAIL.big, lamp: LAMP }, b, g);
        return { body: b.done(), glass: g.done() };
      })());
    }
    // Offene Türen: dunkler Eingang, Flügel zur Seite geschoben
    function doorShape(part, s) {
      return (shapes['door' + part + s] ||= (() => {
        let b = bodywork();
        drawOpenDoor(part, s, b, GREY);
        return b.done();
      })());
    }
    const textShape = (list) => createCards(list);
    function signShape(part, yellow) {
      return (shapes['sign' + part + yellow] ||= createTrainSigns(part, yellow));
    }
    function paint(m, r) {
      let g = m.sign.map.image.getContext('2d'),
        f = (x, y, w, h, c) => {
          g.fillStyle = c;
          g.fillRect(x, y, w, h);
        },
        mark = (x, y, h) => {
          let w = h * 1.75;
          g.lineWidth = h * 0.07;
          g.strokeStyle = g.fillStyle = '#fff';
          g.beginPath();
          g.moveTo(x + h * 0.3, y);
          g.lineTo(x + w, y);
          g.lineTo(x + w - h * 0.3, y + h);
          g.lineTo(x, y + h);
          g.closePath();
          g.stroke();
          g.font = 'italic bold ' + h * 0.82 + 'px Arial';
          g.fillText('AB', x + h * 0.36, y + h * 0.54);
        };
      g.clearRect(0, 0, 1024, 512);
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      f(...FRONT.slice(0, 2), 700, 128, '#0b0f12');
      g.fillStyle = '#f4f8f2';
      g.font = 'bold 96px Arial';
      g.fillText(r.ref + '  ' + r.dest, 24, 68, 655);
      mark(790, 18, 92);
      mark(10, 154, 76);
      g.font = '600 66px Arial';
      g.fillStyle = '#fff';
      g.fillText('Appenzeller Bahnen', 170, 194, 590);
      f(0, 258, 512, 124, '#0b0f12');
      g.fillStyle = '#ffb53a';
      g.font = 'bold 78px Arial';
      g.fillText(r.ref, 14, 322);
      g.font = 'bold 62px Arial';
      g.fillText(r.dest, 178, 322, 320);
      g.fillStyle = '#fff';
      g.font = '600 74px Arial';
      g.fillText(NAMES[r.unit], 520, 322, 490);
      g.font = 'bold 78px Arial';
      g.fillText(4001 + r.unit, 4, 452, 190);
      g.fillText(4101 + r.unit, 260, 452, 190);
      m.sign.map.needsUpdate = true;
    }
    const TRAIN = {
      key: 'bus',
      bit: 4,
      kind: 'tango',
      name: 'Zug der Appenzeller Bahnen',
      wid: HALF * 2,
      hw: HALF,
      hgt: 3.7,
      wb: 4,
      acc: 1,
      top: 17,
      turn: 0,
      bite: 0,
      quick: 1,
      grip: 6,
      brake: 3,
      cam: 16,
      tone: 0.3,
      rear: 5,
    };
    const ORDER = [0, 1, 2, 2, 1, 0],
      BUSY = { path: [], hold: [], stuck: 0, wait: 0, from: 0, to: 0, at: 0, back: 0, rub: 0 },
      fold = new T.BoxGeometry(2.12, 2.85, 1),
      foldMat = new T.MeshStandardMaterial({ color: 0x2d3134, roughness: 0.9 }),
      pool = [];
    // Ein Zug aus sechs Teilen; die hintere Hälfte ist die gedrehte vordere. Jedes Teil gilt dem Verkehr und den Passanten als Fahrzeug (fleet)
    function newModel() {
      let sign = new T.MeshBasicMaterial({
          map: tex(1024, 512, () => {}, true),
          transparent: true,
          depthWrite: false,
        }),
        m = { sign, root: new T.Group(), run: null, inFleet: false };
      S.add(m.root);
      m.cars = ORDER.map((part, i) => {
        let P = PARTS[part],
          g = new T.Group(),
          hl = P.len / 2,
          mesh3 = (geo, mt) => {
            let o = new T.Mesh(geo, mt);
            g.add(o);
            return o;
          };
        m.root.add(g);
        let body = mesh3(carShape(part, i > 2, false).body, paintwork),
          glass = mesh3(carShape(part, i > 2, false).glass, dark),
          text = mesh3(signShape(part, false), sign);
        shadow(g, 4, P.len * 1.16);
        body.castShadow = false;
        let doors = P.door
          ? [1, -1].map((s) => {
              let o = mesh3(doorShape(part, s), paintwork);
              o.visible = false;
              return o;
            })
          : null;
        return {
          part,
          g,
          body,
          glass,
          text,
          doors,
          ve: {
            type: { ...TRAIN, len: P.len, hl },
            group: new T.Group(),
            x: 9e4,
            z: 9e4,
            a: 0,
            v: 0,
            y: null,
            ai: BUSY,
            left: 1,
            rail: m,
          },
        };
      });
      m.cars.forEach((c, i) => {
        if (i) c.ve.front = m.cars[0].ve;
      });
      m.lead = m.cars[0].ve;
      m.folds = new T.InstancedMesh(fold, foldMat, 5);
      m.folds.frustumCulled = false;
      m.root.add(m.folds);
      return m;
    }
    function dress(m, r) {
      m.run = r;
      r.model = m;
      paint(m, r);
      m.root.visible = true;
      m.cars.forEach((c, i) => {
        let y = r.dir ? i > 2 : i < 3,
          s = carShape(c.part, i > 2, y);
        c.body.geometry = s.body;
        c.glass.geometry = s.glass;
        c.text.geometry = signShape(c.part, y);
      });
      m.lead.type.name = said(r);
      m.lead.line = {
        L: { colour: r.colour, stops: r.stops },
        ref: r.ref,
        dest: r.dest,
        s: 0,
        wait: 0,
        served: null,
      };
    }
    function undress(m) {
      if (m.run) m.run.model = null;
      m.run = null;
      m.root.visible = false;
      leaveFleet(m);
    }
    function leaveFleet(m) {
      if (!m.inFleet) return;
      m.inFleet = false;
      for (let c of m.cars) {
        let k = fleet.indexOf(c.ve);
        if (k >= 0) fleet.splice(k, 1);
      }
    }
    // Teile auf das Gleis stellen: Drehgestelle stehen auf der Mitte, die Gelenke folgen den kurzen Mittelteilen
    const A = new T.Vector3(),
      B = new T.Vector3(),
      D = new T.Vector3(),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      Q2 = new T.Quaternion(),
      ONE = new T.Vector3(1, 1, 0.66),
      vec = (v, q) => v.set(q[0], q[1], q[2]);
    function setCar(c, i, X, Y, Z, v) {
      let a = atan2(D.x, -D.z),
        p = Math.asin(Math.max(-1, Math.min(1, D.y))),
        back = i > 2;
      c.g.position.set(X, Y, Z);
      c.g.rotation.set(back ? -p : p, -a + (back ? PI : 0), 0, 'YXZ');
      Object.assign(c.ve, { x: X, z: Z, a, v, y: Y });
    }
    function pose(m, r) {
      let L = LINES[r.dir],
        s = r.s,
        v = r.v,
        c = m.cars,
        J = (pose.J ||= [0, 1, 2, 3].map(() => new T.Vector3()));
      for (let [i, at, a, b] of [
        [1, 13.74, 0, 1],
        [4, 38.86, 2, 3],
      ]) {
        vec(A, spot(L, s - at + 1.2));
        vec(B, spot(L, s - at - 1.2));
        D.subVectors(A, B).normalize();
        vec(B, spot(L, s - at));
        J[a].copy(B).addScaledVector(D, 2.19);
        J[b].copy(B).addScaledVector(D, -2.19);
        setCar(c[i], i, B.x, B.y, B.z, v);
      }
      for (let [i, at, j, o, f] of [
        [0, 3.85, 0, -1.79, 1],
        [2, 23.36, 1, 2.44, -1],
        [3, 29.24, 2, -2.44, 1],
        [5, 48.75, 3, 1.79, -1],
      ]) {
        vec(A, spot(L, s - at));
        D.subVectors(A, J[j]).multiplyScalar(f).normalize();
        setCar(c[i], i, A.x + D.x * o, A.y + D.y * o, A.z + D.z * o, v);
      }
      // Im Tunnel und jenseits der Karte bleibt ein Teil unsichtbar
      c.forEach((q, i) => {
        let n = Math.round(s - [5.64, 13.74, 20.92, 31.68, 38.86, 46.96][i]),
          on =
            n > 0 &&
            n < L.n - 1 &&
            (L.kind[n] != 3 || L.kind[Math.max(0, n - 7)] != 3 || L.kind[Math.min(L.n - 1, n + 7)] != 3) &&
            q.ve.x < 2253 &&
            q.ve.z < 2983;
        q.g.visible = on;
        if (!on || L.kind[n] == 2) {
          q.ve.hidden = !on;
          q.ve.x = 9e4;
        } else q.ve.hidden = false;
        if (!on) return;
        let d = hypot(q.g.position.x - C.position.x, q.g.position.z - C.position.z);
        q.glass.material = d < FAR ? clear : dark;
        q.text.visible = d < 200;
      });
      for (let i = 0; i < 5; i++) {
        let p = c[i],
          q = c[i + 1],
          h1 = p.ve.type.hl * (i > 2 ? -1 : 1),
          h2 = q.ve.type.hl * (i > 1 ? 1 : -1);
        A.set(0, 1.9, h1).applyEuler(p.g.rotation).add(p.g.position);
        B.set(0, 1.9, h2).applyEuler(q.g.rotation).add(q.g.position);
        Q.copy(p.g.quaternion);
        Q2.copy(q.g.quaternion);
        if (i == 2) Q2.multiply(D2);
        A.add(B).multiplyScalar(0.5);
        Q.slerp(Q2, 0.5);
        ONE.z = i == 2 ? 1.5 : 0.72;
        if (!p.g.visible || !q.g.visible) A.y -= 500;
        M.compose(A, Q, ONE);
        m.folds.setMatrixAt(i, M);
      }
      m.folds.instanceMatrix.needsUpdate = true;
    }
    const D2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI);

    // ---------- Fahrbetrieb ----------
    const runs = new Map(),
      near = [],
      now = {};
    let clock = (Date.now() / 1000) % 86400,
      spawnNext = 0;
    function addRun(d, k, tau) {
      let identity = tripIdentity(service, d, k),
        r = {
          key: d + '|' + k,
          dir: d,
          k,
          tau,
          rate: 1,
          s: 0,
          v: 0,
          halt: null,
          rest: 0,
          hold: null,
          model: null,
          ringNext: 0,
          block: 0,
          foe: null,
          late: 0,
          ref: identity.ref,
          dest: identity.destination,
          colour: identity.colour,
          unit: identity.unit,
        };
      r.stops = PLAN[d].halts.map((h) => ({ name: h.h.name, s: h.s }));
      atTime(d, tau, r);
      runs.set(r.key, r);
      return r;
    }
    const due = (r) => clock - (r.k * PERIOD + START[r.dir]),
      middle = (r) => spot(LINES[r.dir], r.s - LEN / 2),
      distance = (r) => {
        let m = 1e9;
        for (let q of [0, LEN / 2, LEN]) {
          let p = spot(LINES[r.dir], r.s - q);
          m = Math.min(m, hypot(p[0] - game.x, p[2] - game.z));
        }
        return m;
      };
    function spawn() {
      for (let d of [0, 1]) {
        let p = PLAN[d].total,
          k1 = Math.floor((clock - START[d]) / PERIOD),
          k0 = Math.ceil((clock - START[d] - p) / PERIOD);
        for (let k = k0; k <= k1; k++)
          if (!runs.has(d + '|' + k) && !(done.get(d) >= k)) addRun(d, k, clock - k * PERIOD - START[d]);
      }
    }
    const done = new Map();
    // Freie Strecke vor der Zugspitze: Fahrzeuge, Spielfigur
    function clearAhead(r, reach) {
      let L = LINES[r.dir],
        p = spot(L, r.s),
        list = [];
      r.foe = null;
      for (let ve of fleet)
        if (
          !ve.rail &&
          !(ve === game.ride && game.passenger) &&
          Math.abs(ve.x - p[0]) < reach + 16 &&
          Math.abs(ve.z - p[2]) < reach + 16 &&
          !(Math.abs((ve.y ?? game.ground(ve.x, ve.z)) - p[1]) > 2.5)
        )
          list.push(ve);
      let foot =
        !game.drive && hypot(game.x - p[0], game.z - p[2]) < reach + 3 && Math.abs(feet() - p[1]) < 2.5;
      if (!list.length && !foot) return reach;
      for (let e = 0.4; e < reach; e += 1.1) {
        let q = spot(L, r.s + e);
        if (foot && hypot(game.x - q[0], game.z - q[2]) < HALF + 0.5) {
          r.foe = 'player';
          return Math.max(0, e - 1.6);
        }
        for (let ve of list)
          if (rectDistance(ve, q[0], q[2]) < HALF + 0.08) {
            let i = Math.round(r.s + e),
              [u, w] = along(L, Math.min(L.n - 2, i)),
              go = Math.max(0, ve.v * (u * sin(ve.a) - w * cos(ve.a)));
            r.foe = ve;
            return Math.max(0, e - 1.9) + go * 1.1;
          }
      }
      return reach;
    }
    // Wer das Gleis versperrt: Verkehr anderswo einsetzen, verlassene Wagen nach einer Weile neben das Gleis schieben
    function unblock(r) {
      let ve = r.foe;
      if (!ve || ve === 'player' || ve === game.ride || ve.front) return;
      if (ve.ai) {
        if (!seenCar(ve.x, ve.z, ve.a, ve.type.hl) || r.block > 11) {
          r.block = 0;
          if (!enterTraffic(ve, false)) {
            releaseTraffic(ve);
            ve.x = 9e4;
            ve.z = 9e4;
          }
        }
        return;
      }
      if (r.block < 18) return;
      let i = nearest(LINES[r.dir], ve.x, ve.z),
        [u, w] = along(LINES[r.dir], i),
        X = LINES[r.dir].x[i],
        Z = LINES[r.dir].z[i],
        A = atan2(u, -w);
      for (let o = 2.6; o < 9; o += 0.4)
        for (let s of [1, -1]) {
          let a = X - w * o * s,
            b = Z + u * o * s;
          if (!onRails(a, b) && poseFree(ve, a, b, A)) {
            Object.assign(ve, { x: a, z: b, a: A });
            if (ve === ownCar) {
              game.cx = a;
              game.cz = b;
              game.ca = A;
            }
            r.block = 0;
            return;
          }
        }
      r.block = 0;
    }
    function drive1(r, dt) {
      let L = LINES[r.dir],
        close = r.model && r.model.inFleet,
        d = 1e9,
        want = 1,
        plan = due(r);
      r.late = plan - r.tau;
      // Ausser Sicht holt jeder Zug seinen Fahrplan wieder ein
      if (Math.abs(r.late) > 0.5 && !(game.passenger?.rail?.run === r) && !r.model) {
        let o = {};
        atTime(r.dir, plan, o);
        let p = spot(L, o.s - LEN / 2);
        if (
          hypot(p[0] - game.x, p[2] - game.z) > NEAR + 80 &&
          ![...runs.values()].some((q) => q !== r && q.dir == r.dir && Math.abs(q.s - o.s) < LEN + 15)
        ) {
          r.tau = plan;
          r.rate = 1;
          r.hold = null;
        }
      }
      // Einspurige Abschnitte: erst hinein, wenn kein Gegenzug drin ist
      let stop = (r.v * r.v) / 2.4 + 5;
      for (let q of SINGLES) {
        let [a, b] = q[r.dir];
        if (r.s > a - 1 && r.s - LEN < b + 2) r.hold = q;
        else if (r.s < a && a - r.s < stop + 4 && r.hold !== q) {
          let busy = false;
          for (let o of runs.values()) if (o.dir != r.dir && o.hold === q) busy = true;
          if (busy) d = Math.min(d, a - r.s - 2);
          else r.hold = q;
        } else if (r.hold === q && r.s - LEN >= b + 2) r.hold = null;
      }
      if (r.late > 1 || r.model)
        for (let o of runs.values())
          if (o !== r && o.dir == r.dir && o.s > r.s && o.s - LEN - r.s < 60)
            d = Math.min(d, o.s - LEN - r.s - 7);
      r.foe = null;
      let deck = L.kind[Math.round(r.s)] > 1;
      if (close && !deck && (!r.halt || r.rest < 1.5)) d = Math.min(d, clearAhead(r, (r.v * r.v) / 3 + 9));
      atTime(r.dir, r.tau, now);
      let vn = now.v;
      if (d < 0.4) want = 0;
      else if (vn > 0.1) want = Math.min(r.late > 3 ? 1.12 : 1, Math.sqrt(3 * d) / vn);
      let hard = d < (r.v * r.v) / 5 ? 4.5 : 2.2;
      r.rate =
        want < r.rate
          ? vn > 0.3
            ? Math.max(want, r.rate - (dt * hard) / vn)
            : want
          : Math.min(want, r.rate + dt / Math.max(vn, 1));
      if (now.halt && r.rest > dt * 2 && now.rest > dt * 2) r.rate = 1;
      let was = r.tau;
      r.tau += dt * r.rate;
      atTime(r.dir, r.tau, now);
      if (close && !deck && now.v > 0.05 && r.model.cars[0].g.visible) {
        let p = spot(L, now.s - 5.64);
        if (!clearPeople(r.model.lead, p[0], p[2], r.model.lead.a)) {
          r.tau = was;
          r.rate = 0;
          atTime(r.dir, was, now);
          now.v = 0;
        }
      }
      let before = r.halt;
      r.s = now.s;
      r.v = now.halt ? 0 : now.v * r.rate;
      r.halt = now.halt;
      r.rest = now.rest;
      // Läuten: beim Anfahren, vor einem Hindernis und wenn Leute nah am Gleis gehen
      if (r.model) {
        let t = performance.now();
        if (before && r.rest < 2.2 && r.rest > 0 && t > r.ringNext) {
          r.ringNext = t + 4000;
          ring(r, 2);
        }
        if (r.foe && d < 16 && t > r.ringNext) {
          r.ringNext = t + (r.v > 1 ? 2500 : 6500);
          ring(r, r.v > 1 ? 3 : 2);
        } else if (close && r.v > 2 && t > r.ringNext) {
          let q = spot(L, r.s + 6 + r.v * 1.2);
          if (
            people.some(
              (p) => p.group.visible && hypot(p.group.position.x - q[0], p.group.position.z - q[2]) < 3.4,
            ) ||
            (!game.drive && hypot(game.x - q[0], game.z - q[2]) < 4.5)
          ) {
            r.ringNext = t + 9000;
            ring(r, 2);
          }
        }
        if (r.foe && r.v < 0.3 && !r.halt) {
          r.block += dt;
          if (r.block > 3) unblock(r);
        } else r.block = 0;
      }
    }
    railwayStep = (dt) => {
      if (!dt) return;
      clock += dt;
      if (clock > spawnNext || spawnNext - clock > 5) {
        spawnNext = clock + 1;
        spawn();
      }
      near.length = 0;
      for (let r of [...runs.values()]) {
        drive1(r, dt);
        if (r.s >= LINES[r.dir].n - 2) {
          done.set(r.dir, Math.max(done.get(r.dir) ?? -1e9, r.k));
          if (r.model) undress(r.model);
          runs.delete(r.key);
          continue;
        }
        let d = distance(r),
          mine = game.passenger?.rail?.run === r;
        if (d < NEAR || mine) {
          if (!r.model) {
            let m = pool.find((m) => !m.run);
            if (!m && pool.length < 4) pool.push((m = newModel()));
            if (m) dress(m, r);
          }
        } else if (r.model && d > NEAR + 30) undress(r.model);
        let m = r.model;
        if (!m) continue;
        pose(m, r);
        if (d < 190 || mine) {
          near.push(r);
          if (!m.inFleet) {
            m.inFleet = true;
            for (let c of m.cars) fleet.push(c.ve);
          }
        } else leaveFleet(m);
        // Türen auf der Perronseite, Anzeige für die Fahrgäste
        let open =
          r.halt &&
          r.rest > 2.4 &&
          r.s == r.halt.s &&
          PLAN[r.dir].leave[r.s] - PLAN[r.dir].arrive[r.s] - r.rest > 1.2
            ? sideOf(r)
            : 0;
        for (let [i, c] of m.cars.entries())
          if (c.doors) c.doors.forEach((o, k) => (o.visible = open == (k ? -1 : 1) * (i > 2 ? -1 : 1)));
        if (m.open != !!open) {
          m.open = !!open;
          if (d < 40 && typeof sfxDoor == 'function') sfxDoor();
        }
        let b = m.lead.line;
        b.s = r.s - m.lead.type.hl + 9.5;
        b.wait = r.halt ? Math.max(0.1, r.rest) : 0;
        b.served = r.halt && r.stops.find((h) => h.s == r.halt.s);
      }
      if (game.passenger?.rail) carry();
      railSound();
    };
    // Perronseite in Fahrtrichtung: 1 rechts, -1 links; bei Mittel- und Einzelperron nach Plan
    const sideOf = (r) => (r.halt ? platformSide(service, r.halt.h.name, r.dir) : 1);
    // Für den Strassenverkehr (freeAhead in traffic.js): kommt auf dem Gleis bei (X,Z) gleich ein Zug? Wer schon darauf steht, fährt weg
    railAhead = (ve, X, Z) =>
      near.length > 0 &&
      isTrainComing(
        near.map((r) => ({ direction: r.dir, at: r.s, speed: r.v, isHalting: !!r.halt, rest: r.rest })),
        net.tracks,
        (d, x, z) => CELLS[d].get(cell(x, z)),
        { x: X, z: Z },
        { x: ve.x, z: ve.z, heading: ve.a, halfLength: ve.type.hl },
      );

    // ---------- Mitfahren ----------
    let inside = false;
    const bus = {
        board: game.boardBus,
        ask: game.askOff,
        ride: game.rideAlong,
        camera: game.insideCamera,
        second: game.secondRide,
        help: game.busHelp,
        buttons: game.busButtons,
      },
      nearTrain = () => {
        if (game.drive || !document.getElementById('big').hidden) return null;
        let ve = nearVehicle();
        return ve?.rail ? ve : null;
      };
    game.boardBus = (ve) => {
      if (!ve.rail) return bus.board(ve);
      let r = ve.rail.run;
      let no = boardingRefusal(service, { speed: r.v, direction: r.dir, stopName: r.halt?.h.name });
      if (no) {
        say(service.texts[no == 'moving' ? 'moving' : 'lastStop']);
        return;
      }
      game.passenger = game.ride = ve;
      game.drive = true;
      game.busInside = true;
      inside = false;
      ve.off = false;
      game.v = 0;
      game.slide = game.steerNow = 0;
      game.carLook = 0;
      game.pitch = -0.3;
      carry();
      say(said(r));
      if (typeof sfxDoor == 'function') sfxDoor();
    };
    game.askOff = () => {
      let ve = game.passenger;
      if (!ve?.rail) return bus.ask();
      let r = ve.rail.run;
      if (r.v < 0.2 && (r.halt || r.block > 3)) stepOff();
      else {
        ve.off = !ve.off;
        say(ve.off ? service.texts.offNext : service.texts.carryOn);
      }
    };
    game.rideAlong = (dt) => {
      if (!game.passenger?.rail) bus.ride(dt);
    };
    function carry() {
      let ve = game.passenger,
        r = ve.rail.run;
      if (!r) {
        game.passenger = game.ride = null;
        game.drive = false;
        return;
      }
      let q = ve.rail.cars[0].g.position;
      game.x = q.x;
      game.z = q.z;
      game.a = ve.a;
      game.v = r.v;
      if (r.halt && (ve.off || isLastStop(service, r.dir, r.halt.h.name))) stepOff();
    }
    function stepOff() {
      let ve = game.passenger,
        m = ve.rail,
        r = m.run,
        e = sideOf(r),
        out = null,
        last = isLastStop(service, r.dir, r.halt?.h.name);
      // Der Reihe nach vor die Türen treten, zuerst auf der Perronseite
      for (let s of [e, -e])
        for (let o of [1.95, 2.6])
          for (let d of [7.43, 19.3, 33.3, 45.2, 13, 26.3]) {
            if (out) break;
            let i = Math.round(r.s - d),
              p = beside(LINES[r.dir], i, o * s);
            if (
              ![-0.3, 0.3].some((k) => hit(p[0] + k, p[2] - 0.3) || hit(p[0] + k, p[2] + 0.3)) &&
              !collisions.some(([u, w, k]) => hypot(u - p[0], w - p[2]) < k + 0.3) &&
              !fleet.some((f) => rectDistance(f, p[0], p[2]) < 0.3)
            )
              out = [p[0], p[2], s];
          }
      if (!out && last) {
        let p = beside(LINES[r.dir], Math.round(r.s - 7.43), e * 1.95);
        out = [p[0], p[2], e];
      }
      if (!out) {
        say(service.texts.noRoom);
        ve.off = true;
        return;
      }
      game.passenger = game.ride = null;
      game.drive = false;
      ve.off = false;
      [game.x, game.z] = out;
      levelReset();
      game.a = ve.a + (out[2] * PI) / 2;
      game.slide = game.steerNow = game.v = 0;
      game.pitch = 0;
      game.busInside = false;
      game.keys = {};
      say(last ? service.texts.mapEnd : service.texts.left);
      if (typeof sfxDoor == 'function') sfxDoor();
    }
    game.secondRide = () => {
      if (game.passenger?.rail) {
        inside = !inside;
        game.pitch = inside ? -0.1 : -0.3;
        game.carLook = 0;
      } else if (nearTrain()) game.boardBus(nearTrain());
      else bus.second();
    };
    game.busHelp = () =>
      game.passenger?.rail
        ? '<strong>E</strong>　Aussteigen　　<strong>F</strong>　' +
          (inside ? 'Ansicht von aussen' : 'Ansicht von vorne')
        : nearTrain()
          ? '<strong>E</strong>　Mitfahren'
          : bus.help();
    game.busButtons = (e, f) => {
      bus.buttons(e, f);
      if (!game.passenger && nearTrain()) f.style.display = 'none';
    };
    // Kamera: über dem Zug oder an der Frontscheibe; im Tunnel immer vorne
    game.insideCamera = () => {
      let m = game.passenger?.rail;
      if (!m) return bus.camera();
      let r = m.run,
        L = LINES[r.dir],
        i = Math.max(0, Math.min(L.n - 1, Math.round(r.s))),
        deep = L.kind[i] == 3 || L.kind[Math.max(0, i - 16)] == 3;
      game.carLook = Math.max(inside || deep ? -1.5 : -PI, Math.min(inside || deep ? 1.5 : PI, game.carLook));
      if (r.v > 1 && performance.now() - lastLook > 1800 && (inside || deep)) game.carLook *= 0.96;
      let g = m.cars[0].g;
      if (inside || deep) {
        let q = spot(L, r.s + 0.15),
          [u, w] = along(L, Math.min(L.n - 2, i + 3));
        C.position.set(q[0], q[1] + 2.35, q[2]);
        C.rotation.set(
          Math.max(-0.7, Math.min(0.5, game.pitch + (inside ? 0.1 : 0.3))) + g.rotation.x,
          -(atan2(u, -w) + game.carLook),
          0,
          'YXZ',
        );
      } else {
        let yaw = game.a + game.carLook,
          d = 15;
        C.position.set(
          game.x - sin(yaw) * d,
          Math.max(
            g.position.y + 7.4 - game.pitch * 3,
            game.ground(game.x - sin(yaw) * d, game.z + cos(yaw) * d) + 1.5,
          ),
          game.z + cos(yaw) * d,
        );
        C.rotation.set(game.pitch, -yaw, 0, 'YXZ');
      }
      tube.visible = deep;
      sky.position.copy(C.position);
      leafClear.value = inside || deep ? 1 : 16;
      hero.group.visible = false;
      game.camDistance = 0;
      game.camHeading = game.a;
    };

    // ---------- Klang ----------
    let roll = null,
      hum = null,
      soundNext = 0;
    function ring(r, n) {
      if (!playing()) return;
      let p = spot(LINES[r.dir], r.s),
        vol = 0.05 * nearness(p[0], p[2], 75);
      if (game.passenger?.rail?.run === r) vol = 0.022;
      if (vol < 0.0015) return;
      let t = audio.currentTime;
      for (let i = 0; i < n; i++)
        for (let [f, w, l] of [
          [1318, 1, 0.9],
          [2636, 0.5, 0.5],
          [3470, 0.22, 0.3],
        ])
          tone(sfxBus, 'sine', f, t + i * 0.26, 0.02, vol * w, { r: l, a: 0.002 });
    }
    function railSound() {
      let t = performance.now();
      if (t < soundNext || !playing()) return;
      soundNext = t + 90;
      if (!roll) {
        roll = noiseLoop('lowpass', 260, 0.6);
        hum = noiseLoop('bandpass', 620, 3);
      }
      let best = 0,
        sp = 0;
      for (let r of near) {
        if (!r.model) continue;
        for (let c of r.model.cars) {
          let l = c.ve.hidden ? 0 : nearness(c.ve.x, c.ve.z, 60);
          if (l > best) {
            best = l;
            sp = r.v;
          }
        }
        if (game.passenger?.rail === r.model) {
          best = 0.5;
          sp = r.v;
        }
      }
      let at = audio.currentTime,
        k = Math.min(1, sp / 12);
      roll.g.gain.setTargetAtTime(best * k * 0.16, at, 0.15);
      hum.g.gain.setTargetAtTime(best * k * 0.035, at, 0.15);
      hum.b.frequency.setTargetAtTime(330 + sp * 42, at, 0.2);
    }

    // ---------- Gleis, Fahrleitung und Haltestellen je Kachel ----------
    const bed = withGrit(
        new T.MeshStandardMaterial({
          side: T.DoubleSide,
          roughness: 1,
          map: tex(256, 128, (g, f) => {
            f(0, 0, 256, 128, '#8a837a');
            for (let i = 0; i < 1500; i++) {
              let c = (92 + Math.random() * 88) | 0;
              f(
                Math.random() * 256,
                Math.random() * 128,
                2 + Math.random() * 3,
                2 + Math.random() * 3,
                `rgb(${c},${c - 5},${c - 12})`,
              );
            }
            for (let y of [20, 84]) {
              f(66, y - 1, 124, 25, '#4f4941');
              f(68, y, 120, 21, '#aaa79f');
              f(68, y, 120, 4, '#c2bfb6');
              f(90, y + 4, 10, 12, '#55504a');
              f(156, y + 4, 10, 12, '#55504a');
            }
          }),
        }),
      ),
      iron = new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.55,
        metalness: 0.15,
      }),
      inlay = iron.clone();
    inlay.polygonOffset = true;
    inlay.polygonOffsetFactor = inlay.polygonOffsetUnits = -7;
    // Sammler für farbige Flächen und Balken
    function pen() {
      let p = [],
        c = [],
        t = new T.Color(),
        o = {
          col(k) {
            t.set(k);
            return o;
          },
          face(a, b, d, e) {
            p.push(...a, ...b, ...d, ...a, ...d, ...e);
            for (let i = 0; i < 6; i++) c.push(t.r, t.g, t.b);
            return o;
          },
          beam(a, b, w, h = w) {
            let u = b[0] - a[0],
              q = b[1] - a[1],
              r = b[2] - a[2],
              l = hypot(u, r);
            if (l < 0.01) {
              let e = w / 2;
              for (let [i, j, m, n] of [
                [-e, -e, e, -e],
                [e, -e, e, e],
                [e, e, -e, e],
                [-e, e, -e, -e],
              ])
                o.face(
                  [a[0] + i, a[1], a[2] + j],
                  [a[0] + m, a[1], a[2] + n],
                  [b[0] + m, b[1], b[2] + n],
                  [b[0] + i, b[1], b[2] + j],
                );
              return o;
            }
            let X = ((-r / l) * w) / 2,
              Z = ((u / l) * w) / 2,
              y = h / 2,
              v = (s, e, f) => [s[0] + X * e, s[1] + y * f, s[2] + Z * e];
            for (let [e, f, g, i] of [
              [-1, 1, 1, 1],
              [1, 1, 1, -1],
              [1, -1, -1, -1],
              [-1, -1, -1, 1],
            ])
              o.face(v(a, e, f), v(a, g, i), v(b, g, i), v(b, e, f));
            return o;
          },
          mesh(m, group) {
            if (!p.length) return null;
            let g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
            g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
            g.computeVertexNormals();
            let q = new T.Mesh(g, m);
            q.receiveShadow = true;
            q.matrixAutoUpdate = false;
            group.add(q);
            return q;
          },
        };
      return o;
    }
    // Stücke des Gleises je Kachel: [Richtung, von, bis]; das zweite Gleis entfällt, wo nur eines liegt
    const pieces = new Map(),
      tileOf = (L, i) => (inCore(L.x[i], L.z[i]) ? 'core' : tileKey(L.x[i], L.z[i]));
    LINES.forEach((L, d) => {
      for (let i = 0, a = 0, k = tileOf(L, 0); i < L.n; i++) {
        let q = i < L.n - 1 ? tileOf(L, i + 1) : null;
        if (q !== k) {
          if (!pieces.has(k)) pieces.set(k, []);
          pieces.get(k).push([d, a, Math.min(L.n - 1, i + 1)]);
          a = i + 1;
          k = q;
        }
      }
    });
    const around = new Map();
    LINES.forEach((L, d) => {
      for (let i = 0; i < L.n; i++)
        if (L.kind[i] == 1)
          for (let a of [-14, 14])
            for (let b of [-14, 14]) {
              let k = tileKey(L.x[i] + a, L.z[i] + b);
              if (!around.has(k)) around.set(k, new Set());
              around.get(k).add(d * 1e5 + i);
            }
    });
    const cross = LINES.map((L) => {
      let o = new Uint8Array(L.n);
      for (let [X, Z] of content.rail.crossings) {
        let i = nearest(L, X, Z);
        if (hypot(L.x[i] - X, L.z[i] - Z) < 7)
          for (let k = -3; k < 4; k++) if (L.kind[i + k] == 1) o[i + k] = 1;
      }
      return o;
    });
    // Tunnelmünder auf dem Gleis nach Trogen: Stelle und Richtung in den Berg
    const MOUTHS = [];
    for (let i = 1; i < EAST.n; i++)
      if ((EAST.kind[i] == 3) != (EAST.kind[i - 1] == 3)) MOUTHS.push([i, EAST.kind[i] == 3 ? 1 : -1]);
    const outsideHill = (X, Z) =>
      MOUTHS.every(([i, e]) => {
        let [u, w] = along(EAST, i),
          dx = X - EAST.x[i],
          dz = Z - EAST.z[i];
        return hypot(dx, dz) > 40 || (dx * u + dz * w) * e < 1;
      });
    tileHooks.push((t, phase) => {
      if (phase == 0) return prepare(t);
      let list = pieces.get(t.key);
      if (list) t.group.add(build(list, (X, Z) => tileHeight(t, X, Z), t));
    });
    function prepare(t) {
      let set = around.get(t.key);
      // Gelände längs des eigenen Trassees auf die Höhe des Schotterbetts bringen
      if (set) {
        let { n, step } = districts,
          near = new Float32Array(n * n).fill(99),
          to = new Float32Array(n * n);
        for (let k of set) {
          let d = k >= 1e5 ? 1 : 0,
            i = k % 1e5,
            L = LINES[d],
            u = Math.round((L.x[i] - t.x0) / step),
            w = Math.round((L.z[i] - t.z0) / step);
          for (let b = Math.max(0, w - 3); b <= Math.min(n - 1, w + 3); b++)
            for (let a = Math.max(0, u - 3); a <= Math.min(n - 1, u + 3); a++) {
              let X = t.x0 + a * step,
                Z = t.z0 + b * step,
                l = hypot(X - L.x[i], Z - L.z[i]);
              if (l < near[b * n + a] && outsideHill(X, Z)) {
                near[b * n + a] = l;
                to[b * n + a] = L.y[i] - (cross[d][i] ? 0.06 : 0.36);
              }
            }
        }
        for (let k = 0; k < n * n; k++)
          if (near[k] < 12) {
            let w = near[k] < 6.2 ? 1 : 1 - (near[k] - 6.2) / 5.8;
            t.ground[k] += Math.round((to[k] * 100 - t.ground[k]) * w);
          }
      }
      if (!pieces.has(t.key)) return;
      // Gleis der Kachel selbst zeichnen statt aus den Kacheldaten; keine Bäume im Gleis; in der Strasse folgt die Höhe dem Gelände
      t.rails = t.rails.filter(([, p]) => {
        for (let i = 0; i < p.length; i += 2)
          if (!onRails(t.cx + p[i] / 100, t.cz + p[i + 1] / 100)) return true;
        return false;
      });
      let free = (X, Z) =>
        !(onRails(X, Z) || onRails(X + 1, Z) || onRails(X - 1, Z) || onRails(X, Z + 1) || onRails(X, Z - 1));
      t.trees = t.trees.filter(([a, b]) => free(t.cx + a / 100, t.cz + b / 100));
      t.trunks = t.trunks.filter(([a, b]) => free(a, b));
      for (let [d, a, b] of pieces.get(t.key)) {
        let L = LINES[d];
        for (let i = a; i < b; i++)
          if (!L.kind[i] && tileOf(L, i) == t.key)
            L.y[i] =
              (tileHeight(t, L.x[i], L.z[i]) * 2 +
                tileHeight(
                  t,
                  (L.x[i] + L.x[Math.max(0, i - 1)]) / 2,
                  (L.z[i] + L.z[Math.max(0, i - 1)]) / 2,
                )) /
              3;
      }
    }
    // Gemaltes Gleis in der Strasse, aus der Ferne sichtbar
    paintHooks.push((t, g, phase) => {
      if (phase != 1) return;
      let list = pieces.get(t.key);
      if (!list) return;
      for (let [w, c, o, k] of [
        [3.2, '#64625e', [0], 0],
        [3.9, '#857c71', [0], 1],
        [0.2, '#454440', [-0.5, 0.5], 0],
        [0.11, '#b9bcbc', [-0.5, 0.5], 0],
      ])
        for (let [d, a, b] of list) {
          let L = LINES[d];
          g.lineWidth = w;
          g.strokeStyle = c;
          g.lineCap = 'butt';
          for (let e of o) {
            let on = false;
            for (let i = Math.max(0, a - 2); i <= Math.min(L.n - 1, b + 2); i += 1) {
              let go = L.kind[i] == k && !(d && single[1][i]);
              if (go) {
                if (!on) {
                  g.beginPath();
                  on = true;
                }
                let p = beside(L, i, e);
                g.lineTo(p[0] - t.cx, p[2] - t.cz);
              }
              if (on && (!go || i >= Math.min(L.n - 1, b + 2))) {
                g.stroke();
                on = false;
              }
            }
          }
        }
    });
    function build(list, H, t) {
      let group = new T.Group(),
        P = pen(),
        F = pen(),
        p = [],
        u = [];
      group.matrixAutoUpdate = false;
      let solidAt = (X, Z) =>
          t && t.solids.some((b) => X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && inRing(b[4], X, Z)),
        mast = (X, Z) => {
          if (t) t.trunks.push([X, Z, 0.18]);
          else collisions.push([X, Z, 0.18]);
        };
      for (let [d, a, b] of list) {
        let L = LINES[d];
        for (let i = a; i < b;) {
          let k = L.kind[i];
          if ((d && single[1][i]) || k == 3 || (!t && marketHas(L, i))) {
            i++;
            continue;
          }
          let j = Math.min(b, i + 2);
          while (j > i + 1 && (L.kind[j] != k || cross[d][j] != cross[d][i])) j--;
          if (!k) {
            // Rillenschienen in der Strasse
            for (let e of [-0.5, 0.5])
              for (let [q, w, c] of [
                [0, 0.13, 0x3d3c39],
                [0, 0.065, 0xc3c6c7],
              ]) {
                let at = (m, o) => {
                  let r = beside(L, m, o);
                  r[1] = Math.max(H(r[0], r[2]), L.y[m] - 0.03) + (w < 0.1 ? 0.022 : 0.014);
                  return r;
                };
                F.col(c).face(
                  at(i, e + q - w / 2),
                  at(i, e + q + w / 2),
                  at(j, e + q + w / 2),
                  at(j, e + q - w / 2),
                );
              }
          } else {
            // Schotterbett und Schienen auf Schwellen; an Übergängen Asphalt bis Schienenoberkante
            let x0 = cross[d][i],
              row = x0
                ? [
                    [-2.3, -0.1],
                    [-1.3, -0.025],
                    [1.3, -0.025],
                    [2.3, -0.1],
                  ]
                : k == 2
                  ? [
                      [-1.5, -0.13],
                      [-1.35, -0.12],
                      [1.35, -0.12],
                      [1.5, -0.13],
                    ]
                  : [
                      [-2.15, -0.5],
                      [-1.4, -0.14],
                      [1.4, -0.14],
                      [2.15, -0.5],
                    ];
            if (x0) {
              P.col(0x66645f);
              for (let m = 1; m < 4; m++)
                P.face(
                  beside(L, i, ...row[m - 1]),
                  beside(L, i, ...row[m]),
                  beside(L, j, ...row[m]),
                  beside(L, j, ...row[m - 1]),
                );
            } else {
              let U = [0.02, 0.17, 0.83, 0.98];
              for (let m = 1; m < 4; m++) {
                let A = beside(L, i, ...row[m - 1]),
                  B = beside(L, i, ...row[m]),
                  D = beside(L, j, ...row[m]),
                  E = beside(L, j, ...row[m - 1]),
                  v = (i / 1.28) % 16,
                  w = v + (j - i) / 1.28;
                p.push(...A, ...B, ...D, ...A, ...D, ...E);
                u.push(U[m - 1], v, U[m], v, U[m], w, U[m - 1], v, U[m], w, U[m - 1], w);
              }
            }
            for (let e of [-0.53, 0.53]) {
              let s = beside(L, i, e, -0.07),
                q = beside(L, j, e, -0.07);
              P.col(0x7a6a5b).beam(s, q, 0.1, 0.13);
              s[1] += 0.067;
              q[1] += 0.067;
              P.col(0xbfc2c2).beam(s, q, 0.06, 0.02);
            }
          }
          i = j;
        }
        // Fahrleitung: Fahrdraht, aussen mit Tragseil und Masten, in der Strasse mit Querseilen an den Häusern
        for (let i = a; i < b;) {
          let j = Math.min(b, i + 6);
          if (L.kind[i] == 3 || L.kind[j] == 3 || (d && single[1][i]) || (!t && marketWire(L, i))) {
            i = j;
            continue;
          }
          let up = (m, h) => [L.x[m], L.y[m] + h, L.z[m]];
          P.col(0x2b2f31).beam(up(i, WIRE), up(j, WIRE), 0.024);
          if (L.kind[i]) (P.beam(up(i, 6.45), up(j, 6.45), 0.022), P.beam(up(i, WIRE), up(i, 6.45), 0.016));
          i = j;
        }
        for (let i = Math.ceil(a / 32) * 32; i < b; i += 32) {
          let k = L.kind[i];
          if (
            k == 3 ||
            L.kind[Math.max(0, i - 12)] == 3 ||
            L.kind[Math.min(L.n - 1, i + 12)] == 3 ||
            (d && single[1][i]) ||
            cross[d][i] ||
            (!t && marketWire(L, i))
          )
            continue;
          if (k) {
            let o = k == 2 ? 2.3 : 2.55,
              s = 1,
              q = beside(L, i, o);
            if (
              solidAt(q[0], q[2]) ||
              (STOPS.some((h) => h.kind == 2 && Math.abs(i - h.at[d]) < 34) && onPlatform(d, i, 1))
            ) {
              s = -1;
              q = beside(L, i, -o);
            }
            if (onRails(q[0], q[2]) && !(single[0][i] && !d)) {
              q = beside(L, i, s * o);
            }
            let y = L.y[i];
            P.col(0x7f888a).beam([q[0], y - 0.6, q[2]], [q[0], y + 7.2, q[2]], 0.17);
            P.beam([q[0], y + 6.75, q[2]], beside(L, i, -s * 0.1, 6.45), 0.06);
            P.beam([q[0], y + 5.7, q[2]], beside(L, i, s * 0.5, 5.62), 0.05);
            P.beam([q[0], y + 5.75, q[2]], beside(L, i, s * 0.9, 6.6), 0.035);
            mast(q[0], q[2]);
          } else if (!d) {
            // Querseil: bis zur nächsten Hauswand, sonst an einen schlanken Mast am Strassenrand
            let ends = [1, -1].map((s) => {
              let pole = null;
              for (let o = s > 0 ? 2.4 : 5; o < 17; o += 0.5) {
                let q = beside(L, i, o * s);
                if (solidAt(q[0], q[2]) || (!t && footprint(q[0], q[2]))) return [q, false];
                if (!pole && o > 3 && !onRails(q[0], q[2]) && t && kerbside(t, q[0], q[2])) pole = q;
              }
              return pole ? [pole, true] : null;
            });
            if (!ends[0] || !ends[1]) continue;
            let y = L.y[i] + 7.3,
              tip = ends.map(([q, m]) => {
                if (m) {
                  let g = H(q[0], q[2]);
                  P.col(0x6d7678).beam([q[0], g, q[2]], [q[0], y + 0.5, q[2]], 0.15);
                  mast(q[0], q[2]);
                }
                return [q[0], y + 0.3, q[2]];
              }),
              c = up2(L, i, y - L.y[i]);
            P.col(0x2b2f31).beam(tip[0], c, 0.02);
            P.beam(c, tip[1], 0.02);
            P.beam(c, up2(L, i, WIRE), 0.016);
          }
        }
      }
      if (p.length) {
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
        g.computeVertexNormals();
        let o = new T.Mesh(g, bed);
        o.receiveShadow = true;
        o.matrixAutoUpdate = false;
        group.add(o);
      }
      for (let h of platforms) if (h.key == (t ? t.key : 'core')) drawPlatform(h, P, H, group, mast);
      if (t) for (let m of MOUTHS) if (tileKey(EAST.x[m[0]], EAST.z[m[0]]) == t.key) drawMouth(m, P, group);
      if (t) for (let [X, Z] of content.rail.crossings) if (tileKey(X, Z) == t.key) drawCross(X, Z, P, mast);
      P.mesh(iron, group);
      F.mesh(inlay, group);
      return group;
    }
    const up2 = (L, i, h) => [L.x[i], L.y[i] + h, L.z[i]];
    // Am Trottoir: neben allen Fahrbahnen der Kachel, aber nicht im Haus
    function kerbside(t, X, Z) {
      let lx = (X - t.cx) * 100,
        lz = (Z - t.cz) * 100;
      for (let r of t.roads) {
        let w = (ROAD_STYLE[r[1].replace('_link', '')] || [3])[0] * 50 + 35,
          p = r[4];
        for (let i = 2; i < p.length; i += 2)
          if (lineGap(p[i - 2], p[i - 1], p[i], p[i + 1], lx, lz) < w) return false;
      }
      return true;
    }
    // In der Altstadt liegen Gleis und Fahrdraht zwischen Schibenertor und Spisertor schon (old-town/market.js)
    const marketHas = (L, i) =>
        L === EAST
          ? L.x[i] > -337.6 && !(L.x[i] > 202.5 && L.z[i] > 9.5)
          : L.x[i] > -339.3 && !(L.x[i] > 209 && L.z[i] > -6.7),
      marketWire = (L, i) => L.x[i] > -215 && L.x[i] < 125;
    // ---------- Perrons ----------
    // Einzelne Stücke von 4 m, damit sie der Kurve folgen und man darauf gehen kann (addStrip in decks.js)
    const platforms = [],
      nameSigns = {},
      onPlatform = (d, i, s) => platforms.some((h) => h.d == d && h.s == s && i >= h.a && i <= h.b);
    for (let h of STOPS)
      if (h.kind)
        for (let d of [0, 1]) {
          let s = platformSide(service, h.name, d),
            L = LINES[d],
            c = h.at[d];
          if (d && single[1][c]) continue;
          for (let a = c - 28; a < c + 28; a += 4) {
            let i = Math.max(0, Math.min(L.n - 5, a)),
              low = h.kind == 1,
              w0 = 1.36,
              w1 = h.name == 'Notkersegg' && !d ? 3.7 : low ? 2.9 : 3.9;
            platforms.push({
              h,
              d,
              s,
              a: i,
              b: i + 4,
              w0,
              w1,
              low,
              mid: Math.abs(a - c) < 4 && a <= c,
              roof: !low && !(h.name == 'Notkersegg' && !d) && a >= c - 8 && a < c + 8,
              end: a == c - 28 ? -1 : a + 4 >= c + 28 ? 1 : 0,
              key: tileOf(L, i + 2),
              sign: a == c - 20 || a == c + 16,
            });
            let p = beside(L, i, (s * (w0 + w1)) / 2),
              q = beside(L, i + 4, (s * (w0 + w1)) / 2);
            addStrip(p[0], p[2], q[0], q[2], L.y[i] + 0.3, L.y[i + 4] + 0.3, (w1 - w0) / 2, {
              thick: 0.3,
              name: null,
            });
          }
        }
    function drawPlatform(e, P, H, group, mast) {
      let { h, d, s, a, b, w0, w1 } = e,
        L = LINES[d],
        top = 0.3,
        at = (i, o, y = top) => beside(L, i, s * o, y);
      P.col(0x8f8c86).face(at(a, w0), at(a, w1), at(b, w1), at(b, w0));
      P.col(0xd2cdc2).face(at(a, w0, -0.5), at(a, w0), at(b, w0), at(b, w0, -0.5));
      P.face(
        at(a, w0, top + 0.008),
        at(a, w0 + 0.3, top + 0.008),
        at(b, w0 + 0.3, top + 0.008),
        at(b, w0, top + 0.008),
      );
      P.col(0xf1efe8).face(
        at(a, w0 + 0.62, top + 0.008),
        at(a, w0 + 0.72, top + 0.008),
        at(b, w0 + 0.72, top + 0.008),
        at(b, w0 + 0.62, top + 0.008),
      );
      P.col(0xa9a49a).face(at(a, w1, -0.9), at(a, w1), at(b, w1), at(b, w1, -0.9));
      for (let [i, k] of [
        [a, -1],
        [b, 1],
      ])
        if (e.end == k) P.face(at(i, w0, -0.6), at(i, w1, -0.6), at(i, w1), at(i, w0));
      if (e.sign) {
        let m = (nameSigns[h.name] ||= new T.MeshBasicMaterial({
            map: tex(512, 128, (g, f) => {
              f(0, 0, 512, 128, '#22283a');
              f(0, 0, 512, 8, '#d8232a');
              g.fillStyle = '#fff';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.font = 'bold 64px Arial';
              g.fillText(h.name, 256, 70, 480);
            }),
          })),
          o = w1 - 0.25,
          A = at(a + 1, o),
          B = at(a + 3, o);
        P.col(0x565d60).beam(at(a + 1, o), at(a + 1, o, 3.1), 0.09);
        P.beam(at(a + 3, o), at(a + 3, o, 3.1), 0.09);
        mast(A[0], A[2]);
        mast(B[0], B[2]);
        for (let k of [-1, 1]) {
          let l = (i) => {
              let q = at(i, o + k * 0.06, 0);
              return (y) => [q[0], L.y[i] + y, q[2]];
            },
            I = k * s < 0 ? a + 3 : a + 1,
            J = k * s < 0 ? a + 1 : a + 3,
            x0 = l(I),
            x1 = l(J),
            g = textBox(x0(2.5), x1(2.5), x1(3), x0(3));
          group.add(new T.Mesh(g, m));
        }
      }
      // Unterstand: Glasrückwand, flaches Dach, Bank
      if (e.roof) {
        let o = w1 - 0.2;
        P.col(0x3d4447);
        for (let i of [a, b]) P.beam(at(i, o), at(i, o, 2.75), 0.09);
        P.col(0x4a5154).face(
          at(a, w0 + 0.7, 2.85),
          at(a, w1 + 0.1, 2.72),
          at(b, w1 + 0.1, 2.72),
          at(b, w0 + 0.7, 2.85),
        );
        P.face(at(a, w0 + 0.7, 2.97), at(a, w1 + 0.1, 2.84), at(b, w1 + 0.1, 2.84), at(b, w0 + 0.7, 2.97));
        P.col(0xd8232a).face(
          at(a, w0 + 0.7, 2.83),
          at(a, w0 + 0.7, 2.98),
          at(b, w0 + 0.7, 2.98),
          at(b, w0 + 0.7, 2.83),
        );
        P.col(0x9a7448).beam(at(a + 0.0, o - 0.4, 0.76), at(b, o - 0.4, 0.76), 0.42, 0.07);
        P.col(0x565d60);
        for (let i of [a + 1, b - 1]) P.beam(at(i, o - 0.4, 0.3), at(i, o - 0.4, 0.74), 0.1);
        for (let i of [a, a + 2, b]) {
          let q = at(i, o);
          mast(q[0], q[2]);
        }
        let g = textBox(at(a, o, 0.6), at(b, o, 0.6), at(b, o, 2.5), at(a, o, 2.5));
        group.add(new T.Mesh(g, pane));
      }
    }
    const pane = new T.MeshStandardMaterial({
      color: 0xbfd3d6,
      transparent: true,
      opacity: 0.35,
      roughness: 0.2,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const textBox = (a, b, c, d) => textShape([[a, b, c, d, [0, 0, 1024, 512]]]);
    // Tunnelmund: Betonrahmen vor dem Hang, innen dunkel
    const night = new T.MeshBasicMaterial({ color: 0x0b0d0e });
    function drawMouth([i, e], P, group) {
      let front = i - e * 7,
        back = i + e * 9,
        w = 2.35,
        W = 3.5,
        top = 6.3,
        T2 = 7.5,
        L = EAST,
        q = (k, o, h) => beside(L, k, o, h);
      P.col(0xb9b6ae);
      for (let s of [-1, 1]) {
        P.face(q(front, s * w, -0.8), q(front, s * W, -0.8), q(front, s * W, T2), q(front, s * w, T2));
        P.face(q(front, s * W, -1.5), q(back, s * W, -1.5), q(back, s * W, T2), q(front, s * W, T2));
        P.col(0x6d6c68).face(
          q(front, s * w, -0.5),
          q(back, s * w, -0.5),
          q(back, s * w, top),
          q(front, s * w, top),
        );
        P.col(0xb9b6ae);
        // Flügelmauern
        let a = q(front, s * W, -1),
          b = q(front + e * 3, s * 9.5, -1),
          c = q(front + e * 3, s * 9.5, 2.6),
          d = q(front, s * W, T2 - 0.6);
        P.col(0xa9a69e).face(a, b, c, d);
        P.col(0xb9b6ae);
      }
      P.face(q(front, -w, top), q(front, w, top), q(front, w, T2), q(front, -w, T2));
      P.face(q(front, -W, T2), q(front, W, T2), q(back, W, T2), q(back, -W, T2));
      P.col(0x6d6c68).face(q(front, -w, top), q(front, w, top), q(back, w, top), q(back, -w, top));
      let m = i - e * 5,
        g = new T.BufferGeometry(),
        v = [q(m, -w, -0.6), q(m, w, -0.6), q(m, w, top), q(m, -w, top)];
      if (e < 0) v.reverse();
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]], 3),
      );
      let o = new T.Mesh(g, night);
      o.userData.mouth = true;
      group.add(o);
    }
    // Andreaskreuze am Übergang
    function drawCross(X, Z, P, mast) {
      let i = nearest(EAST, X, Z);
      if (EAST.kind[i] != 1 || hypot(EAST.x[i] - X, EAST.z[i] - Z) > 4) return;
      let j = twin[i];
      for (let [L, k, s] of [
        [EAST, i, 1],
        [WEST, j, 1],
      ]) {
        let q = beside(L, Math.max(1, k - 4), s * 2.7);
        if (single[0][i] && L === WEST) q = beside(EAST, i + 4, -2.7);
        if (game.districtSolid(q[0], q[2])) continue;
        let y = L.y[k] - 0.3,
          [u, w] = along(L, k);
        P.col(0x8b9294).beam([q[0], y, q[2]], [q[0], y + 2.7, q[2]], 0.08);
        for (let e of [-1, 1]) {
          P.col(0xf3f2ee).beam(
            [q[0] - u * 0.5, y + 2.45 - e * 0.28, q[2] - w * 0.5],
            [q[0] + u * 0.5, y + 2.45 + e * 0.28, q[2] + w * 0.5],
            0.05,
            0.15,
          );
          for (let m of [-0.42, 0.42])
            P.col(0xd8232a).beam(
              [q[0] + u * (m - 0.09), y + 2.45 + e * 0.56 * (m - 0.09), q[2] + w * (m - 0.09)],
              [q[0] + u * (m + 0.09), y + 2.45 + e * 0.56 * (m + 0.09), q[2] + w * (m + 0.09)],
              0.06,
              0.16,
            );
        }
        mast(q[0], q[2]);
      }
    }
    // Röhre für die Fahrt durch den Ruckhaldetunnel, nur dann sichtbar
    const tube = new T.Group();
    tube.visible = false;
    S.add(tube);
    {
      let P = pen(),
        ring = [[2.3, -0.14]];
      for (let k = 0; k <= 12; k++) {
        let b = PI * (-0.13 + (1.26 * k) / 12);
        ring.push([2.5 * cos(b), 2.6 + 2.9 * sin(b)]);
      }
      ring.push([-2.3, -0.14]);
      let from = MOUTHS[0][0] - 4,
        to = MOUTHS[1][0] + 4,
        p = [],
        u = [];
      for (let i = from; i < to; i += 6) {
        let j = Math.min(to, i + 6),
          lit = Math.round(i / 6) % 4 == 0;
        for (let k = 1; k < ring.length; k++) {
          let c = lit && (k == 5 || k == 10) ? 0xfff0c8 : [0x4a4b49, 0x555653][(i / 6 + (k > 7)) & 1];
          P.col(c).face(
            beside(EAST, i, ...ring[k - 1]),
            beside(EAST, i, ...ring[k]),
            beside(EAST, j, ...ring[k]),
            beside(EAST, j, ...ring[k - 1]),
          );
        }
        P.col(0x3a3835).face(
          beside(EAST, i, -2.4, -0.14),
          beside(EAST, i, 2.4, -0.14),
          beside(EAST, j, 2.4, -0.14),
          beside(EAST, j, -2.4, -0.14),
        );
        for (let e of [-0.53, 0.53])
          P.col(0x9a9d9d).beam(beside(EAST, i, e, -0.05), beside(EAST, j, e, -0.05), 0.07, 0.1);
        for (let m = 0; m < 6; m += 1.2) {
          let n = i + m;
          P.col(0x5c5a55).face(
            beside(EAST, Math.floor(n), -1.1, -0.13),
            beside(EAST, Math.floor(n), 1.1, -0.13),
            spotSide(n + 0.3, 1.1),
            spotSide(n + 0.3, -1.1),
          );
        }
      }
      function spotSide(n, o) {
        let q = spot(EAST, n),
          [a, b] = along(EAST, Math.min(EAST.n - 2, Math.round(n)));
        return [q[0] - b * o, q[1] - 0.13, q[2] + a * o];
      }
      let m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
      P.mesh(m, tube);
    }
    // Die beiden Anschlussstücke am Rand der Altstadt
    {
      let list = pieces.get('core');
      if (list) {
        let g = build(list, game.ground, null);
        S.add(g);
        coreParts.push(g);
      }
    }
    // Für Prüfskripte
    railway = {
      PERIOD,
      LINES,
      PLAN,
      STOPS,
      SINGLES,
      START,
      pause,
      runs,
      pool,
      near,
      single,
      twin,
      atTime,
      spot,
      beside,
      get clock() {
        return clock;
      },
      set clock(v) {
        clock = v;
        runs.clear();
        done.clear();
        for (let m of pool) undress(m);
        spawn();
      },
      LEN,
      MOUTHS,
      platforms,
    };
  }
}
