// SANGAL ONE · Linienbusse: Linie und Zielanzeige, Haltestellen, Gelenke, Mitfahren
// Die Linien kommen aus bus-data.js; gefahren wird mit driveTraffic (traffic.js)
import * as T from 'three';
import { game } from '../core/state.js';
import { content } from '../core/loaded-data.js';
import { paintBusSigns } from '../../world/vehicles/bus-signs';
import { createCards } from '../../world/vehicles/picture-cards';
import {
  createBusLines,
  exitToFollow,
  fittingLines,
  nextLineStop,
  spotOnLine,
} from '../../domain/transit/bus-route';
import {
  JOINT as JOINT_GAP,
  describeRide,
  exitSpots,
  pullTails as pullTailParts,
} from '../../domain/transit/bus-riding';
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
export let BUS_KINDS;
export function setup() {
  BUS_KINDS = content.buses.kinds;
  const texts = content.buses.texts,
    said = (text, line) => text.replace('{ref}', line.ref).replace('{destination}', line.dest);
  game.passenger = null;
  game.busInside = false;
  {
    // Die Linien liegen als Weg x,z mit Strecke at; Haltestellen haben ihre Stelle s auf dem Weg
    const lines = createBusLines(content.buses).map((L) => ({
      ...L,
      dest: L.destination,
      stops: L.stops.map((h) => ({ ...h, s: h.at })),
    }));
    // Nächste Stelle der Linie zu (X,Z), auf Wunsch nur in Fahrtrichtung A und ab der Strecke from
    function spotOn(L, X, Z, A = null, from = -1, reach = 1e5) {
      let p = spotOnLine(L, { x: X, z: Z, heading: A }, { from, reach });
      return { d: p.gap, s: p.at };
    }

    // ---------- Anzeigen und Schriften ----------
    // Ein Bild je Bus: oben Linie und Ziel, darunter die Anschriften und die Kontrollschilder
    function paintSigns(ve) {
      let c = ve.sign.map.image;
      paintBusSigns(c.getContext('2d'), {
        kind: ve.type.kind,
        line: ve.line && { ref: ve.line.ref, destination: ve.line.dest },
        number: ve.number,
        plate: ve.plate,
        plateCount: PLATES,
        plates: paintwork.map.image,
      });
      ve.sign.map.needsUpdate = true;
    }
    // Kleine Tafeln über der Karosserie: [Ecken links unten, rechts unten, rechts oben, links oben, Ausschnitt im Bild]
    const cards = createCards;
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
          hitchX: 1e9,
          hitchZ: 0,
          axleX: 0,
          axleZ: 0,
          axle,
          get halfLength() {
            return type.hl;
          },
          get ai() {
            return ve.ai;
          },
        };
        fleet.push(q);
        return q;
      });
    };

    // ---------- Gelenke ----------
    const JOINT = JOINT_GAP,
      FOLDS = 11,
      foldMat = new T.MeshStandardMaterial({ color: 0x84868a, roughness: 0.9 }),
      FOLD = new T.BoxGeometry(2.4, 2.72, 0.1);
    // Jeder Wagenteil wird an seinem Gelenk gezogen, die Achse läuft nach
    pullTails = (ve) =>
      pullTailParts({ x: ve.x, z: ve.z, a: ve.a, v: ve.v, halfLength: ve.type.hl }, ve.tails);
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
      let fit = fittingLines(lines, BUS_KINDS, ve.type.kind, { x: X, z: Z, heading: A }).map((f) => [
        f.line,
        { d: f.spot.gap, s: f.spot.at },
      ]);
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
    followLine = (ve, o) => exitToFollow(ve.line.L, ve.line.s, o);
    // Die nächste Haltestelle ab der Front des Busses
    const nextStop = (ve) => {
      let b = ve.line;
      return b && nextLineStop(b.L, { at: b.s, served: b.served }, ve.type.hl);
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
            if (ve === game.passenger) say(said(texts.continuesAs, ve.line));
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
      say(ve.line ? said(texts.ride, ve.line) : texts.rideIn.replace('{name}', ve.type.name));
      chime();
    };
    game.askOff = () => {
      let ve = game.passenger;
      if (Math.abs(ve.v) < 0.3) getOff();
      else {
        ve.off = true;
        say(texts.stops);
      }
    };
    // Aussteigen: durch die vordere oder mittlere Türe rechts, sonst wo Platz ist
    function getOff() {
      let ve = game.passenger,
        b = ve.line,
        { hl, hw } = ve.type,
        spots = exitSpots(hl, hw);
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
        say(texts.noRoom);
        return;
      }
      if (b) b.wait = Math.max(b.wait, 3);
      game.slide = game.steerNow = game.v = 0;
      game.pitch = 0;
      game.busInside = false;
      game.keys = {};
      say(texts.left);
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
      say(ve.line ? said(texts.turnsAs, ve.line) : texts.turns);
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
        ? texts.helpRiding.replace('{view}', game.busInside ? texts.helpOutside : texts.helpFront)
        : nearBus()
          ? texts.helpNear
          : '';
    game.busButtons = (e, f) => {
      let near = nearBus(),
        on = !!(game.passenger || near);
      f.style.display = on ? 'block' : 'none';
      if (game.passenger) f.textContent = texts.buttonLook;
      else if (near) {
        e.textContent = texts.buttonRide;
        f.textContent = texts.buttonDrive;
      }
    };
    // Kleine Anzeige: als Fahrgast und neben einem Bus
    setInterval(() => {
      let ve = game.passenger || nearBus();
      root.toggle('riding', !!game.passenger);
      box.hidden = !ve || !document.getElementById('big').hidden;
      if (box.hidden) return;
      let b = ve.line,
        r = describeRide(
          b && {
            line: b.L,
            ref: b.ref,
            destination: b.dest,
            wait: b.wait,
            served: b.served,
            astray: b.astray,
          },
          { name: ve.type.name, asksToGetOff: !!ve.off, nextStop: nextStop(ve) },
          texts,
        );
      show(r.tag, r.goal, r.next, b?.L.colour);
    }, 250);
    busLines = lines;
    forceLine = setLine;
  }
}
