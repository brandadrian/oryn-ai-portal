// SANGAL ONE · Strassenfiguren: Pipo, der fröhliche Rega-Fan, und der Mann, der nach einem Stutz fragt
// Beide sind eigene Figuren aus wenigen Netzen, darum laufen sie nicht durch batchCrowd. Ein Netz je Glied, Farben in den Ecken
import * as T from 'three';
import { VOICES, speak as speakVoice, utter as utterLine } from '../../audio/voice-synth';
import {
  angleBetween,
  bend,
  createBodyBuilder,
  createPartShapes,
  createPartsBuilder,
  turnTo,
} from '../../world/people/figure-builder';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { C, PI, S, atan2, cos, cube, hypot, mat, mesh, sin, tex } from '../core/renderer.js';
import { faces, people, portraitMat, shadow, shirtGeo, sleeves, trousers } from './people.js';
import { bubbles } from './reactions.js';
import { audio, burst, gainNode, nearness, playing, sfxBus, soundOn, tone } from '../audio/sound.js';
import { MONUMENTS, standY } from './player.js';
import { inCore, tileKey } from '../city/districts.js';
import { GAP, gapAt, seen } from '../traffic/traffic.js';
import { tileHooks } from '../city/district-build.js';
import { sayLine } from '../audio/voices.js';
import { fleet, rectDistance } from '../traffic/vehicles.js';
import { archive } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { levelOn } from '../city/decks.js';
import { cityTime } from '../core/loop.js';

export let streetPeople;
export function setup() {
  {
    const { rod, round } = createPartShapes();
    const parts = createPartsBuilder(rod);
    const body = createBodyBuilder(
      { shirt: shirtGeo, sleeves, trousers, addToScene: (object) => S.add(object), addShadow: shadow },
      parts,
      { rod, round },
    );
    const near = angleBetween;
    // Blase über dem Kopf: notfalls weicht ein Spruch der Passanten
    function talk(f, text, ms) {
      let b =
        bubbles.find((b) => b.p === f.stand) || bubbles.find((b) => !b.p) || bubbles.find((b) => !b.own);
      if (!b) return;
      b.p = f.stand;
      b.end = performance.now() + ms;
      b.d.textContent = text;
    }

    // ---- Stimmen: see src/audio/voice-synth.ts ----
    const voiceWorld = {
      isPlaying: () => playing(),
      context: () => audio,
      gainNode: (volume) => gainNode(volume, sfxBus),
      output: () => sfxBus,
      listener: () => ({ x: game.x, z: game.z, angle: game.a }),
    };
    const utter = (ctx, to, at, line, look) => utterLine(ctx, to, at, line, look);
    const voice = (who, line, X, Z) => speakVoice(voiceWorld, who, line, X, Z);
    function click(X, Z) {
      if (playing()) {
        let v = nearness(X, Z, 25),
          t = audio.currentTime;
        if (v > 0.01) {
          burst(sfxBus, t, 0.03, 0.16 * v, 'highpass', 3200);
          burst(sfxBus, t + 0.07, 0.04, 0.11 * v, 'bandpass', 1700);
        }
      }
    }
    function coinSound() {
      if (!playing()) return;
      let t = audio.currentTime;
      for (let [f, w, at] of [
        [2350, 0.05, 0],
        [3920, 0.035, 0],
        [5600, 0.018, 0],
        [2640, 0.05, 0.09],
        [4400, 0.035, 0.09],
        [6300, 0.016, 0.09],
      ])
        tone(sfxBus, 'sine', f, t + at, 0.03, w, { r: 0.38, a: 0.002 });
    }

    // ---- Pipo ----
    const RED = 0xd3202b,
      WHITE = 0xf6f4ee,
      BLACK = 0x1b1d20;
    // Gemaltes, frei erfundenes Gesicht: rote Wangen und ein breites Lachen
    const pipoFace = (() => {
      let geo = faces[0].clone(),
        { uv, position } = geo.attributes;
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, 0.5 + position.getX(j) * 0.94, 0.5 + position.getY(j) * 0.98);
      return [
        geo,
        mat(
          tex(256, 256, (g, f) => {
            f(0, 0, 256, 256, '#e6b08a');
            let spot = (x, y, r, c) => {
              let k = g.createRadialGradient(x, y, 1, x, y, r);
              k.addColorStop(0, c);
              k.addColorStop(1, c.slice(0, 7) + '00');
              f(x - r, y - r, r * 2, r * 2, k);
            };
            spot(62, 158, 40, '#d9735fb0');
            spot(194, 158, 40, '#d9735fb0');
            spot(128, 128, 26, '#f2c6a2c0');
            spot(128, 150, 20, '#c9835fa0');
            g.lineCap = 'round';
            g.strokeStyle = '#8a5a3c';
            g.lineWidth = 9;
            for (let s of [-1, 1]) {
              g.beginPath();
              g.moveTo(128 + s * 26, 70);
              g.quadraticCurveTo(128 + s * 48, 54, 128 + s * 72, 70);
              g.stroke();
            }
            // Mund mit Zähnen, darum herum Lachfalten
            g.fillStyle = '#7c1f22';
            g.beginPath();
            g.moveTo(80, 172);
            g.quadraticCurveTo(128, 186, 176, 172);
            g.quadraticCurveTo(166, 222, 128, 224);
            g.quadraticCurveTo(90, 222, 80, 172);
            g.fill();
            g.save();
            g.clip();
            f(70, 160, 116, 32, '#fffdf6');
            g.fillStyle = '#d4666a';
            g.beginPath();
            g.ellipse(128, 222, 26, 15, 0, 0, 7);
            g.fill();
            g.restore();
            g.strokeStyle = '#b4674f';
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(80, 172);
            g.quadraticCurveTo(128, 186, 176, 172);
            g.stroke();
            g.lineWidth = 5;
            for (let s of [-1, 1]) {
              g.beginPath();
              g.moveTo(128 + s * 50, 162);
              g.quadraticCurveTo(128 + s * 62, 172, 128 + s * 56, 186);
              g.stroke();
            }
          }),
        ),
      ];
    })();
    // Feldstecher und Kamera hängen vor der Brust, oder er hält sie vor die Augen
    function createPipo() {
      let f = body({
        coat: RED,
        pants: 0x2c3a4e,
        skin: 0xe0a985,
        shoe: 0x6a4a32,
        wide: 1.18,
        face: pipoFace,
        torso(t) {
          t.add(rod, WHITE, 0, 1.16, 0, 0.462, 0.085, 0.35)
            .add(rod, 0xd9dde0, 0, 1.16, 0, 0.466, 0.024, 0.354)
            .add(rod, WHITE, 0, 1.425, 0, 0.2, 0.05, 0.19)
            .add(cube, WHITE, 0, 1.02, 0.168, 0.014, 0.3, 0.02)
            .add(rod, 0x3b4350, 0, 0.86, 0, 0.37, 0.035, 0.285);
          // Rucksack mit Trägern, Deckel und Trinkflasche
          t.add(round, 0x24506b, 0, 1.17, -0.235, 0.33, 0.46, 0.22)
            .add(round, 0x1b3d53, 0, 1.1, -0.315, 0.25, 0.24, 0.12)
            .add(round, 0x2f6484, 0, 1.36, -0.225, 0.29, 0.12, 0.2)
            .add(rod, 0xd8dcdc, 0.19, 1.07, -0.22, 0.065, 0.2, 0.065);
          for (let s of [-1, 1])
            t.bar(0x1b3d53, [s * 0.12, 1.435, -0.05], [s * 0.125, 1.36, 0.166], 0.045, 0.02, cube)
              .bar(0x1b3d53, [s * 0.125, 1.36, 0.166], [s * 0.15, 1.19, 0.136], 0.045, 0.02, cube)
              .bar(0x1b3d53, [s * 0.15, 1.19, 0.136], [s * 0.215, 1.07, 0.03], 0.045, 0.02, cube);
        },
        arm(a) {
          a.add(rod, WHITE, 0, -0.17, 0, 0.126, 0.05, 0.158);
        },
        fore(a) {
          a.add(rod, BLACK, 0, -0.245, 0, 0.114, 0.03, 0.13);
        },
        head(h) {
          h.add(round, 0x7b5a3c, 0, 0.15, -0.045, 0.222, 0.2, 0.185);
          h.add(round, WHITE, 0, 0.222, -0.006, 0.238, 0.165, 0.262)
            .add(rod, RED, 0, 0.19, -0.006, 0.236, 0.03, 0.258)
            .add(round, RED, 0, 0.205, 0.14, 0.205, 0.022, 0.2, 0.12)
            // kleiner Helikopter vorne auf der Mütze
            .add(round, RED, -0.012, 0.248, 0.113, 0.042, 0.028, 0.02, -0.5)
            .add(cube, RED, 0.022, 0.253, 0.1115, 0.042, 0.007, 0.008, -0.5)
            .add(cube, RED, -0.01, 0.27, 0.1005, 0.074, 0.006, 0.008, -0.5)
            .add(round, RED, 0, 0.305, -0.006, 0.025, 0.015, 0.025);
          // Nase, Sonnenbrille
          h.add(round, 0xe3a683, 0, 0.1, 0.142, 0.042, 0.055, 0.05);
          for (let s of [-1, 1])
            h.add(round, 0x10151a, s * 0.049, 0.147, 0.126, 0.088, 0.058, 0.034)
              .add(round, 0x3d5a70, s * 0.056, 0.157, 0.1405, 0.03, 0.014, 0.008)
              .add(cube, 0x10151a, s * 0.1, 0.152, 0.055, 0.01, 0.014, 0.15);
          h.add(cube, 0x10151a, 0, 0.156, 0.14, 0.03, 0.01, 0.012);
        },
      });
      let strap = parts();
      for (let s of [-1, 1])
        strap
          .bar(BLACK, [s * 0.085, 1.44, 0.05], [s * 0.1, 1.33, 0.18], 0.022, 0.008, cube)
          .bar(BLACK, [s * 0.1, 1.33, 0.18], [s * 0.065, 1.02, 0.2], 0.022, 0.008, cube);
      strap = strap.mesh(f.group);
      // Kamera mit langem hellem Objektiv, z zeigt nach vorne
      let cam = parts()
        .add(cube, BLACK, 0, 0, 0, 0.15, 0.095, 0.06)
        .add(cube, BLACK, 0, 0.06, 0, 0.06, 0.035, 0.055)
        .add(cube, 0x2b2e32, -0.06, -0.005, 0.035, 0.03, 0.085, 0.03)
        .add(rod, BLACK, 0, 0, 0.06, 0.072, 0.07, 0.072, PI / 2)
        .add(rod, 0xe9e6dc, 0, 0, 0.14, 0.08, 0.1, 0.08, PI / 2)
        .add(rod, RED, 0, 0, 0.19, 0.083, 0.008, 0.083, PI / 2)
        .add(rod, 0xe9e6dc, 0, 0, 0.225, 0.092, 0.07, 0.092, PI / 2)
        .add(rod, BLACK, 0, 0, 0.295, 0.104, 0.075, 0.104, PI / 2)
        .add(rod, 0x31485e, 0, 0, 0.3335, 0.08, 0.003, 0.08, PI / 2)
        .mesh(f.group);
      let glass = parts();
      for (let s of [-1, 1])
        glass
          .add(rod, BLACK, s * 0.036, 0, 0, 0.052, 0.11, 0.052, PI / 2)
          .add(rod, 0x2d3033, s * 0.04, 0, 0.07, 0.066, 0.04, 0.066, PI / 2)
          .add(rod, 0x31485e, s * 0.04, 0, 0.0905, 0.05, 0.002, 0.05, PI / 2);
      glass = glass.add(cube, BLACK, 0, 0.006, 0.01, 0.04, 0.025, 0.05).mesh(f.group);
      return { f, strap, cam, glass };
    }
    function makePipo(X, Z, home) {
      let { f, strap, cam, glass } = createPipo();
      // Klappstuhl mit Thermoskanne, steht neben ihm
      let stool = new T.Group(),
        c = cos(home),
        s = sin(home);
      S.add(stool);
      let q = parts();
      for (let e of [-1, 1]) {
        q.bar(0x8d9498, [-0.17, 0.02, e * 0.14], [0.17, 0.42, e * 0.14], 0.022);
        q.bar(0x8d9498, [0.17, 0.02, e * 0.14], [-0.17, 0.42, e * 0.14], 0.022);
        q.bar(0x8d9498, [e * 0.17, 0.42, -0.16], [e * 0.17, 0.42, 0.16], 0.022);
        q.bar(0x8d9498, [e * 0.17, 0.02, -0.16], [e * 0.17, 0.02, 0.16], 0.022);
      }
      q.add(cube, 0x2f6484, 0, 0.415, 0, 0.35, 0.018, 0.29)
        .add(rod, 0xb9c0c3, -0.05, 0.55, 0.02, 0.085, 0.25, 0.085)
        .add(rod, RED, -0.05, 0.7, 0.02, 0.078, 0.06, 0.078)
        .add(rod, BLACK, -0.05, 0.455, 0.02, 0.087, 0.03, 0.087)
        .add(rod, WHITE, 0.09, 0.455, -0.03, 0.07, 0.065, 0.07)
        .add(rod, 0x4a2c18, 0.09, 0.489, -0.03, 0.058, 0.002, 0.058);
      let side = [X + 0.82 * c - 0.1 * s, Z - 0.82 * s - 0.1 * c];
      q.mesh(stool);
      let post = [X, Z, 0.36];
      MONUMENTS.push(post, [...side, 0.22]);
      // Fahrzeuge: Abstandsraster der Altstadt nachführen, ausserhalb zählt die Liste der Kachel
      if (inCore(X, Z)) {
        let R = 12;
        for (let j = -R; j <= R; j++)
          for (let i = -R; i <= R; i++) {
            let I = Math.round((X - GAP.x) / GAP.s) + i,
              J = Math.round((Z - GAP.z) / GAP.s) + j,
              u = GAP.x + (I + 0.5) * GAP.s,
              w = GAP.z + (J + 0.5) * GAP.s,
              n = J * GAP.w + I;
            GAP.d[n] = Math.min(
              GAP.d[n],
              Math.max(0, Math.min(hypot(u - X, w - Z) - 0.5, hypot(u - side[0], w - side[1]) - 0.3)),
            );
          }
      } else
        tileHooks.push((t, phase) => {
          if (phase && t.key == tileKey(X, Z)) t.trunks.push([X, Z, 0.5], [...side, 0.3]);
        });
      Object.assign(f, {
        x: X,
        z: Z,
        home,
        side,
        stool,
        strap,
        cam,
        glass,
        yaw: home,
        mode: 'schauen',
        left: 2,
        t: 0,
        met: -99,
        away: true,
        spoke: -99,
        nextLine: 0,
        clock: 0,
        hop: 0,
        lift: 0,
        peer: 0,
        flash: 0,
        rega: 0,
        // Unterwegs zur Spielfigur: nur der Klappstuhl bleibt stehen
        leave(gone) {
          f.gone = gone;
          post[2] = gone ? 0 : 0.36;
        },
      });
      return f;
    }

    // Sprüche: [Text, Lautschrift, Haltung]
    const spoken = content.talk.pipo;
    const toPair = ({ text, sound }) => [text, sound];
    const HELLO = toPair(spoken.hello),
      CHEER = toPair(spoken.cheer);
    const CHAT = spoken.chat.map(({ text, sound, gesture }) => [text, sound, gesture]);
    const WATCH = [CHEER, ...spoken.watch.map(toPair)];
    const any = (l) => l[Math.floor(Math.random() * l.length)];
    function pipoSays(f, [text, line], ms = 2900) {
      talk(f, text, ms);
      if (!sayLine(text, f.x, f.z, 40)) voice('pipo', line, f.x, f.z);
      f.spoke = f.clock;
      f.nextLine = f.clock + 13 + Math.random() * 12;
    }
    function setMode(f, m, left) {
      f.mode = m;
      f.left = left;
      f.t = 0;
      f.flash = 0.9;
    }
    function pipoStep(f, dt) {
      let D = hypot(f.x - game.x, f.z - game.z),
        show = D < 95;
      f.stool.visible = show;
      f.group.visible = show && !f.gone;
      if (f.gone) f.stool.position.set(f.side[0], game.ground(...f.side), f.side[1]);
      if (!show || f.gone) {
        f.away = true;
        return;
      }
      if (!dt) return;
      let y = game.ground(f.x, f.z),
        level = Math.abs(standY() - y) < 3;
      f.stool.position.set(f.side[0], game.ground(...f.side), f.side[1]);
      f.stool.rotation.y = f.home + 0.5;
      f.clock += dt;
      f.t += dt;
      f.left -= dt;
      if (D > 20) f.away = true;
      let heli = window.rega,
        sky = heli && heli.flying && hypot(heli.x - f.x, heli.z - f.z) < 450 ? heli : null,
        me = atan2(game.x - f.x, game.z - f.z),
        close = D < 14 && level;
      if (sky) {
        // Die Rega fliegt: jubeln, zeigen, fotografieren im Wechsel
        if (!f.rega) {
          f.rega = 1;
          setMode(f, 'jubeln', 2.6);
          f.nextLine = 0;
        } else if (f.left < 0)
          setMode(
            f,
            f.mode == 'jubeln' ? 'zeigen' : f.mode == 'zeigen' ? 'foto' : 'jubeln',
            f.mode == 'zeigen' ? 4.5 : 2.6,
          );
        if (f.clock > f.nextLine && D < 60) {
          pipoSays(f, f.rega++ % 3 == 1 ? CHEER : any(WATCH));
          f.nextLine = f.clock + 5 + Math.random() * 4;
        }
      } else {
        f.rega = 0;
        // Gleich nach dem Start warten, bis der Browser den Ton freigibt
        if (D < 16 && level && f.away && f.clock - f.met > 10 && (!soundOn || playing() || f.clock > 20)) {
          f.met = f.clock;
          f.away = false;
          setMode(f, 'grüssen', 3.4);
          pipoSays(f, HELLO, 3200);
        } else if (close && f.clock > f.nextLine && f.left < 0) {
          let l = any(CHAT);
          setMode(f, l[2], 3);
          pipoSays(f, l);
        } else if (f.left < 0)
          setMode(
            f,
            any(['schauen', 'schauen', 'feldstecher', 'winken', 'hüpfen', 'foto', 'stehen']),
            2.5 + Math.random() * 2.5,
          );
      }
      // Blick: zur Rega, zur Spielfigur oder in den Himmel
      let want = sky
        ? atan2(sky.x - f.x, sky.z - f.z)
        : f.mode == 'grüssen' || (close && !['schauen', 'feldstecher', 'foto', 'zeigen'].includes(f.mode))
          ? me
          : f.home + 0.7 * sin(f.clock * 0.31);
      turnTo(f, want, dt, sky ? 4 : 5);
      let steep = sky ? Math.min(1.1, atan2(sky.y - y - 1.5, hypot(sky.x - f.x, sky.z - f.z))) : 0.55,
        w = f.clock * 9,
        peer = f.mode == 'foto' || f.mode == 'feldstecher';
      let L = [0.05 * sin(f.clock * 1.7), 0.1, -0.25, 0],
        R = [-0.05 * sin(f.clock * 1.7), 0.1, -0.25, 0],
        head = [0, 0],
        hop = 0;
      if (f.mode == 'schauen') {
        head = [-0.5, 0.25 * sin(f.clock * 0.8)];
        R = [-1.75, 0.35, -1.9, -0.75];
      }
      if (f.mode == 'lauschen') {
        head = [-0.15, 0.35];
        R = [-1.5, 0.9, -2.3, -0.35];
      }
      if (peer) {
        head = [-steep * 0.85, 0];
        let u = steep * 0.75;
        L = R = [-0.95 - u, 0.12, -2.1 + u * 0.2, -0.58];
      }
      if (f.mode == 'zeigen') {
        head = [-steep * 0.8, 0];
        R = [-1.6 - steep, 0.05, -0.08, 0];
        L = [-0.3, 0.35, -1.2, -0.5];
        hop = sky ? 0.1 : 0;
      }
      if (f.mode == 'grüssen' || f.mode == 'winken') {
        head = [-0.08, 0.06 * sin(w * 0.5)];
        R = [-0.15, 2.15, 0, 0.55 + 0.55 * sin(w)];
        hop = f.mode == 'grüssen' ? 0.09 : 0.03;
      }
      if (f.mode == 'hüpfen') {
        head = [-0.1, 0];
        L = R = [-0.5, 0.45, -1.5, 0];
        hop = 0.12;
      }
      if (f.mode == 'jubeln') {
        head = [-steep * 0.7, 0];
        L = [-0.2, 2.5, 0, 0.3 * sin(w * 1.3)];
        R = [-0.2, 2.5, 0, 0.3 * sin(w * 1.3 + 2)];
        hop = 0.3;
      }
      bend(f, [L, R, head], dt, peer ? 7 : 10);
      // Hüpfen: federt in den Knien
      f.lift += (hop - f.lift) * Math.min(1, dt * 8);
      let j = sin(f.clock * (f.lift > 0.2 ? 8.5 : 7)),
        up = Math.max(0, j) * f.lift,
        dip = Math.max(0, -j) * Math.min(0.09, f.lift * 0.5),
        k = Math.acos(1 - dip / 0.84);
      f.group.position.set(f.x, y + up - dip, f.z);
      for (let l of f.legs) {
        l.hip.rotation.x = -k - up * 0.5;
        l.knee.rotation.x = 2 * k + up * 1.6;
      }
      // Kamera oder Feldstecher zwischen Brust und Augen
      f.peer += ((peer ? 1 : 0) - f.peer) * Math.min(1, dt * 7);
      let e = f.peer,
        p = steep * 0.85,
        foto = f.mode == 'foto' || (f.last == 'foto' && !peer);
      if (peer) f.last = f.mode;
      // Augen vor der Achse des Kopfs, der nach hinten nickt
      let place = (o, on, rest, tilt) => {
        let q = on ? e : 0,
          Y = 1.47 + 0.147 * cos(p) + 0.19 * sin(p),
          z1 = 0.19 * cos(p) - 0.147 * sin(p);
        o.position.set(0, rest[0] + (Y - rest[0]) * q, rest[1] + (z1 - rest[1]) * q);
        o.rotation.x = tilt + (-p - tilt) * q;
      };
      place(f.cam, foto, [1, 0.235], 0.75);
      place(f.glass, !foto, [1.24, 0.215], 1.1);
      f.strap.visible = !foto || e < 0.25;
      if (f.mode == 'foto' && f.t > f.flash && e > 0.8) {
        f.flash = f.t + 0.45 + Math.random() * 0.7;
        click(f.x, f.z);
      }
    }

    // ---- Der Mann mit dem Stutz ----
    const ask = document.createElement('div');
    ask.id = 'stutz';
    ask.className = 'questionButtons';
    ask.hidden = true;
    ask.setAttribute('role', 'group');
    ask.setAttribute('aria-label', 'Heschmer no en Stutz?');
    ask.innerHTML =
      '<button><kbd>J</kbd>Do hesch en Franke</button><button><kbd>N</kbd>Sorry, hüt nöd</button>';
    document.body.append(ask);
    [...ask.children].forEach((b, i) => {
      b.tabIndex = -1;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        answer(!i);
      });
    });
    // Solange die Frage offen ist, gehört N der Antwort und nicht dem Ton
    addEventListener(
      'keydown',
      (e) => {
        if (ask.hidden || (e.code != 'KeyJ' && e.code != 'KeyN')) return;
        e.stopImmediatePropagation();
        if (!e.repeat) answer(e.code == 'KeyJ');
      },
      true,
    );
    const man = body({
      coat: 0x3d5a4c,
      pants: 0x33415a,
      skin: 0xb37c61,
      shoe: 0x4a3a2e,
      sole: 0x2b2724,
      face: [faces[0], portraitMat],
      torso(t) {
        t.add(rod, 0xe9e6dd, 0, 1.44, 0.006, 0.16, 0.05, 0.155)
          .add(rod, 0x31493d, 0, 1.415, 0, 0.235, 0.045, 0.2)
          .add(cube, 0x2a3f35, 0, 1.13, 0.17, 0.012, 0.5, 0.018)
          .add(rod, 0x2e4439, 0, 0.855, 0, 0.405, 0.05, 0.315);
        for (let s of [-1, 1]) t.add(cube, 0x31493d, s * 0.11, 0.98, 0.142, 0.09, 0.012, 0.02, 0, s * 0.35);
      },
      fore(a) {
        a.add(rod, 0x31493d, 0, -0.245, 0, 0.114, 0.035, 0.13);
      },
      head(h) {
        h.add(round, 0x31271e, 0, 0.228, -0.005, 0.226, 0.13, 0.247).add(
          round,
          0x31271e,
          0,
          0.162,
          -0.052,
          0.222,
          0.2,
          0.175,
        );
      },
    });
    // Stellvertreter in der Liste der Passanten: so bremsen Fahrzeuge für ihn, und man läuft nicht durch ihn hindurch. X,Z ist sein Ort, ox,oz der Schub beim Ausweichen
    const ghost = { group: new T.Group(), limbs: [] },
      coin = mesh(
        new T.CylinderGeometry(0.0116 * 2, 0.0116 * 2, 0.004, 14),
        new T.MeshStandardMaterial({ color: 0xd9dcdf, metalness: 0.3, roughness: 0.4 }),
      );
    coin.visible = false;
    coin.castShadow = false;
    man.stand = ghost;
    Object.assign(man, {
      state: 'weg',
      wait: 120,
      x: 0,
      z: 0,
      yaw: 0,
      stride: 0,
      swing: 0,
      path: [],
      plan: 0,
      t: 0,
      tries: 0,
    });
    const SIZE = 0.5,
      HALF = 68,
      WIDTH = HALF * 2 + 1;
    // Wegenetz: von einer Stelle aus alle begehbaren Zellen, jede kennt ihren Vorgänger
    function spread(X, Z) {
      let from = new Int32Array(WIDTH * WIDTH).fill(-1),
        list = [HALF * WIDTH + HALF],
        cars = fleet.filter((v) => Math.abs(v.x - X) < 45 && Math.abs(v.z - Z) < 45);
      let o = {
        from,
        list,
        at: (n) => [X + ((n % WIDTH) - HALF) * SIZE, Z + (Math.floor(n / WIDTH) - HALF) * SIZE],
        cell: (u, w) => (Math.round((w - Z) / SIZE) + HALF) * WIDTH + Math.round((u - X) / SIZE) + HALF,
      };
      from[list[0]] = list[0];
      for (let k = 0; k < list.length; k++) {
        let n = list[k],
          i = n % WIDTH,
          j = Math.floor(n / WIDTH);
        if (i < 1 || j < 1 || i > WIDTH - 2 || j > WIDTH - 2) continue;
        for (let d of [1, -1, WIDTH, -WIDTH, WIDTH + 1, WIDTH - 1, 1 - WIDTH, -1 - WIDTH]) {
          let m = n + d;
          if (from[m] >= 0) continue;
          let [u, w] = o.at(m);
          if (
            gapAt(u, w) < (hypot(u - X, w - Z) < 1.3 ? 0.1 : 0.45) ||
            cars.some((v) => rectDistance(v, u, w) < 0.5)
          )
            continue;
          from[m] = n;
          list.push(m);
        }
      }
      return o;
    }
    function trail(f, n) {
      let p = [];
      if (!(f.from[n] >= 0)) return p;
      for (let k = 0; k < 400; k++) {
        p.push(f.at(n));
        if (f.from[n] == n) break;
        n = f.from[n];
      }
      return p;
    }
    function open(a, b, c, d) {
      let l = hypot(c - a, d - b);
      for (let s = 0.3; s < l; s += 0.3)
        if (gapAt(a + ((c - a) * s) / l, b + ((d - b) * s) / l) < 0.4) return false;
      return true;
    }
    const central = () => game.x > -283 && game.x < 158 && game.z > -354 && game.z < 191,
      menu = () => archive.open || info.open || !document.getElementById('big').hidden;
    function resetStandIn(ghost, x, z) {
      Object.assign(ghost, {
        X: x,
        Z: z,
        U: x,
        V: z,
        L: 1,
        offset: 0,
        speed: 0,
        lag: 0,
        ox: 0,
        oz: 0,
        still: 0,
        scare: 0,
        hop: 0,
        vy: 0,
        face: 0,
        waits: false,
        turn: false,
        home: null,
      });
    }
    // Ausser Sicht in rund 20 Metern auftauchen, am liebsten vor der Spielfigur
    function appear(now) {
      let f = spread(game.x, game.z),
        best = null,
        top = -1,
        cells = f.list.filter((n) => {
          let [u, w] = f.at(n),
            l = hypot(u - game.x, w - game.z);
          return l > 18 && l < 27;
        });
      for (let k = 0; k < 60 && cells.length; k++) {
        let n = cells[Math.floor(Math.random() * cells.length)],
          [u, w] = f.at(n),
          d = ((u - game.x) * sin(game.a) - (w - game.z) * cos(game.a)) / 20,
          score = d + Math.random() * 0.4 + 2;
        if (score <= top || gapAt(u, w) < 0.7 || (!now && seen(u, w, 1)) || trail(f, n).length > 90) continue;
        best = [u, w];
        top = score;
      }
      if (!best) return false;
      [man.x, man.z] = best;
      Object.assign(man, {
        state: 'kommt',
        t: 0,
        path: [],
        plan: 0,
        still: 0,
        yaw: atan2(game.x - man.x, game.z - man.z),
      });
      resetStandIn(ghost, man.x, man.z);
      ghost.group.position.set(man.x, game.ground(man.x, man.z), man.z);
      ghost.group.visible = true;
      if (!people.includes(ghost)) people.push(ghost);
      return true;
    }
    function vanish(next) {
      let k = people.indexOf(ghost);
      if (k >= 0) people.splice(k, 1);
      man.group.visible = coin.visible = false;
      ask.hidden = true;
      man.state = 'weg';
      man.wait = next ?? 240 + Math.random() * 180;
    }
    function manSays(text, line, ms) {
      talk(man, text, ms);
      if (!sayLine(text, man.x, man.z, 30, () => [man.x, man.z])) voice('mann', line, man.x, man.z);
    }
    function answer(yes) {
      if (man.state != 'fragt') return;
      ask.hidden = true;
      man.t = 0;
      if (yes) {
        man.state = 'dankt';
        coinSound();
        manSays(
          'Merci vilmol, schöne Tag no!',
          'm e4 r s iii7 _ f i3 l m oo5 l _ S OO4 n e2 _ t aaa5 k n oo1',
          3200,
        );
      } else {
        man.state = 'grüsst';
        manSays('Kei Problem, schöne Tag!', 'k E e3 i _ p r o3 b l ee5 m _ S OO4 n e2 _ t aaa3 k', 3000);
      }
    }
    function manStep(dt) {
      if (man.state == 'weg') {
        if (!dt || game.drive || menu()) return;
        man.wait -= dt;
        if (man.wait < 0 && central() && levelOn == null && !appear()) man.wait = 3;
        return;
      }
      // Gestossen von Fahrzeugen: Ort übernehmen
      if (ghost.home) {
        vanish(60);
        return;
      }
      man.x += ghost.ox;
      man.z += ghost.oz;
      ghost.ox = ghost.oz = ghost.still = 0;
      ghost.turn = false;
      let D = hypot(man.x - game.x, man.z - game.z),
        me = atan2(game.x - man.x, game.z - man.z),
        asking = man.state == 'fragt';
      man.t += dt;
      if (D > 75) {
        vanish(120);
        return;
      }
      ask.hidden = !asking || menu();
      if (!dt) return;
      let L = [0, 0.09, -0.16, 0],
        R = [0, 0.09, -0.16, 0],
        head = [0, 0],
        pace = 0,
        goal = null;
      if (man.state == 'kommt' || man.state == 'geht') {
        man.plan -= dt;
        if (man.state == 'kommt') {
          if (game.drive || man.t > 50 || !central()) {
            man.state = 'geht';
            man.path = [];
            man.t = 0;
            man.late = true;
          } else if (D < 1.7 || (D < 2.6 && Math.abs(game.v) > 1 && open(man.x, man.z, game.x, game.z))) {
            man.state = 'fragt';
            man.t = 0;
            man.late = false;
            manSays('Heschmer no en Stutz?', 'h E2 S m xx1 r _ n o2 _ x n0 _ S t uu4 t s', 6000);
          } else if (man.plan < 0) {
            man.plan = 0.7;
            let f = spread(game.x, game.z);
            man.path = trail(f, f.cell(man.x, man.z));
            if (!man.path.length) man.path = [[game.x, game.z]];
          }
        } else {
          // Weg suchen, der ausser Sicht führt; verschwinden, sobald ihn niemand mehr sieht
          if (man.plan < 0) {
            man.plan = 0.5;
            if ((D > 13 && man.t > 4 && !seen(man.x, man.z, 1.5)) || D > 48) {
              vanish(man.late ? 90 : undefined);
              return;
            }
            if (!man.path.length) {
              let f = spread(man.x, man.z),
                best = null,
                top = -9;
              for (let k = 0; k < 40; k++) {
                let n = f.list[Math.floor((0.35 + 0.65 * Math.random()) * f.list.length)],
                  [u, w] = f.at(n),
                  l = hypot(u - game.x, w - game.z),
                  s =
                    Math.min(30, l) / 15 -
                    Math.max(0, cos(atan2(u - man.x, w - man.z) - me)) * 2 +
                    (l > 15 && !seen(u, w, 1) ? 2 : 0);
                if (s > top) {
                  top = s;
                  best = n;
                }
              }
              man.path = trail(f, best).reverse();
            }
          }
        }
        // Zum fernsten Wegpunkt mit freier Bahn
        while (man.path.length > 1 && hypot(man.path[0][0] - man.x, man.path[0][1] - man.z) < 0.5)
          man.path.shift();
        for (let k = Math.min(man.path.length - 1, 16); k > 0; k--)
          if (open(man.x, man.z, ...man.path[k])) {
            man.path.splice(0, k);
            break;
          }
        goal = man.path[0];
        if (goal && man.path.length == 1 && hypot(goal[0] - man.x, goal[1] - man.z) < 0.4) {
          goal = null;
          man.path = [];
        }
        if (goal) pace = man.state == 'kommt' && D > 7 && Math.abs(game.v) > 1 ? 2.2 : 1.45;
        if (man.state == 'kommt' && D < 4) pace = Math.min(pace, 1.2);
      }
      if (goal && !(ghost.waits && man.still < 5)) {
        man.still = 0;
        // Den Passanten ausweichen
        let yaw = atan2(goal[0] - man.x, goal[1] - man.z);
        turnTo(man, yaw, dt, 6);
        pace *= Math.max(0.2, cos(near(man.yaw, yaw)));
        let X = man.x + sin(man.yaw) * pace * dt,
          Z = man.z + cos(man.yaw) * pace * dt;
        for (let p of people) {
          if (p === ghost || !p.group.visible) continue;
          let dx = X - p.group.position.x,
            dz = Z - p.group.position.z,
            l = hypot(dx, dz);
          if (l < 0.8 && l > 0.01) {
            X += (dx / l) * Math.min(0.8 - l, dt * 1.5);
            Z += (dz / l) * Math.min(0.8 - l, dt * 1.5);
          }
        }
        let l = hypot(X - game.x, Z - game.z);
        if (
          (l < 1.1 && l < D) ||
          (gapAt(X, Z) < 0.22 && gapAt(X, Z) < gapAt(man.x, man.z)) ||
          fleet.some((ve) => {
            let e = Math.abs(ve.x - X) < 16 && Math.abs(ve.z - Z) < 16 ? rectDistance(ve, X, Z) : 9;
            return e < 0.25 && e < rectDistance(ve, man.x, man.z);
          })
        ) {
          man.plan = Math.min(man.plan, 0.1);
          pace = 0;
        } else {
          man.x = X;
          man.z = Z;
        }
        ghost.U = man.x + sin(man.yaw);
        ghost.V = man.z + cos(man.yaw);
      } else {
        pace = 0;
        man.still = (man.still || 0) + dt;
        ghost.U = man.x;
        ghost.V = man.z;
      }
      if (asking) {
        turnTo(man, me, dt);
        R = [-0.62, 0.12, -0.95, -0.1];
        head = [0.03, 0.08 * sin(man.t * 1.4)];
        if (D > 5.5 || game.drive || man.t > 25) answer(false);
      }
      if (man.state == 'dankt') {
        turnTo(man, me, dt);
        R = man.t < 1.5 ? [-0.75, 0.1, -0.75, -0.1] : [-0.5, 0.05, -1.9, -0.5];
        head = [man.t > 0.6 && man.t < 1.6 ? 0.28 : 0, 0];
        // Die Münze wandert von der Spielfigur in seine Hand
        let k = man.t / 0.55;
        coin.visible = k < 1;
        if (k < 1) {
          coin.position.set(
            game.x + (man.x + sin(man.yaw) * 0.45 - game.x) * (0.25 + 0.75 * k),
            standY() + 1.05 + 0.35 * sin(k * PI),
            game.z + (man.z + cos(man.yaw) * 0.45 - game.z) * (0.25 + 0.75 * k),
          );
          coin.rotation.set(k * 14, 0, k * 5);
        }
        if (man.t > 2.6) {
          man.state = 'geht';
          man.path = [];
          man.plan = man.t = 0;
        }
      }
      if (man.state == 'grüsst') {
        turnTo(man, me, dt);
        if (man.t < 1.5) {
          L = R = [-0.25, 0.3, -1.25, 0.75];
          head = [0, 0.12];
        }
        if (man.t > 2.2) {
          man.state = 'geht';
          man.path = [];
          man.plan = man.t = 0;
        }
      }
      // Gehen
      man.stride += pace * dt * 2.5;
      man.swing += ((pace > 0.3 ? 0.46 : 0) - man.swing) * Math.min(1, dt * 8);
      let w = man.swing * sin(man.stride);
      if (pace > 0.3) {
        L[0] = 0.75 * w;
        R[0] = -0.75 * w;
      }
      bend(man, [L, R, head], dt);
      for (let { hip, knee, s } of man.legs) {
        hip.rotation.x = s * w - 0.08 * man.swing;
        knee.rotation.x = 1.15 * man.swing * Math.max(0, s * cos(man.stride));
      }
      if (man.state == 'kommt' || man.state == 'geht') {
        let m = Math.floor(man.stride / PI);
        if (m !== man.step) {
          man.step = m;
          if (playing() && pace > 0.3)
            burst(
              sfxBus,
              audio.currentTime,
              0.06,
              0.05 * nearness(man.x, man.z, 16),
              'bandpass',
              520 + Math.random() * 250,
              1.1,
            );
        }
      }
      let y = game.ground(man.x, man.z);
      man.group.position.set(man.x, y + 0.026 * Math.abs(cos(man.stride)) * man.swing * 2, man.z);
      ghost.X = man.x;
      ghost.Z = man.z;
      ghost.group.position.set(man.x, y, man.z);
      man.group.visible = hypot(man.x - C.position.x, man.z - C.position.z) > 0.8 && D < 55;
    }

    const pipos = [makePipo(-136.2, -152.6, -1.7), makePipo(-494.5, 128.5, 2.3)];
    // Läuft neben der Hauptschleife her, im Takt der Spielzeit: bei offenen Menüs steht alles still
    let clockLast = null;
    function streetStep() {
      requestAnimationFrame(streetStep);
      if (typeof cityTime == 'undefined') return;
      let dt = clockLast === null ? 0 : Math.max(0, Math.min(0.1, (cityTime - clockLast) / 1000));
      clockLast = cityTime;
      try {
        for (let f of pipos) pipoStep(f, dt);
        manStep(dt);
      } catch (e) {
        console.error(e);
      }
    }
    requestAnimationFrame(streetStep);
    // Für Prüfskripte: streetPeople.come() ruft den Mann sofort
    streetPeople = {
      get asking() {
        return !ask.hidden;
      },
      kit: { parts, body, bend, turnTo, talk },
      shapes: { rod, ball: round, cube },
      plainFace: [faces[0], portraitMat],
      createPipo: () => createPipo().f,
      resetStandIn,
      pipos,
      man,
      ghost,
      answer,
      come: () => {
        if (man.state != 'weg') vanish();
        return appear();
      },
      vanish,
      mode: setMode,
      say: pipoSays,
      utter,
      VOICES,
      LINES: { HELLO, CHEER, CHAT, WATCH },
    };
  }
}
