// SANGAL ONE · Spielfiguren Saba und Ueli: eigene, feiner gebaute Körper mit denselben Gelenken wie die Passanten
import * as T from 'three';
import { game } from '../core/state.js';
import { LEVEL } from '../core/quality/levels.js';
import { PI, S, atan2, cos, cube, hypot, mesh, sin, tex } from '../core/renderer.js';
import { blob, hero, people } from './people.js';
import { hop } from '../ui/camera.js';
import { archive } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { audio, burst, playing, sfxBus, tone } from '../audio/sound.js';
import { evade, speak } from './reactions.js';
import { sayLine } from '../audio/voices.js';
import { starting } from '../ui/start.js';
import { settings } from '../ui/settings.js';
import { cityTime } from '../core/loop.js';
import { gapAt } from '../traffic/traffic.js';
import { hit } from './player.js';

export let character, heroHead, punching, chooseCharacter, punch, mutterNow, stagger, figureKit;
export const CHARACTERS = {
  saba: {
    name: 'Saba',
    text: 'Kräftig, graue Locken, Zahnstocher im Mund. Brummelt ab und zu und kann boxen.',
  },
  ueli: { name: 'Ueli', text: 'Schnauz, goldene Brille, Edelweisshemd. Freundlich und immer pünktlich.' },
};
export function setup() {
  character = 'saba';
  heroHead = null;
  punching = 0;
  {
    const fine = LEVEL != 'niedrig',
      paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T.DoubleSide }),
      shiny = new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.25,
        metalness: 0.55,
        side: T.DoubleSide,
      });
    // Edelweisshemd: blauer Stoff mit feinen Streifen und Blüten
    const cloth = new T.MeshStandardMaterial({
      roughness: 0.9,
      side: T.DoubleSide,
      map: tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, '#3f6fa8');
        for (let i = 0; i < 16; i++) f(i * 16, 0, 2, 256, '#6d97c6');
        for (let [X, Y] of [
          [32, 40],
          [96, 104],
          [160, 40],
          [224, 104],
          [32, 168],
          [96, 232],
          [160, 168],
          [224, 232],
        ]) {
          g.fillStyle = '#fff';
          for (let k = 0; k < 7; k++) {
            g.save();
            g.translate(X, Y);
            g.rotate((k * PI * 2) / 7);
            g.beginPath();
            g.ellipse(0, -10, 4.2, 10, 0, 0, 7);
            g.fill();
            g.restore();
          }
          g.fillStyle = '#e9c33c';
          g.beginPath();
          g.arc(X, Y, 5, 0, 7);
          g.fill();
          g.strokeStyle = '#4f8a4b';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(X, Y + 18);
          g.lineTo(X + 3, Y + 30);
          g.stroke();
          f(X + 20, Y - 26, 5, 5, '#c8342f');
        }
      }),
    });
    cloth.map.repeat.set(3, 3);
    // Netz aus Ringen: [Höhe, halbe Breite, Tiefe vorne, Tiefe hinten, Mitte z]
    function loft(rings, n = fine ? 28 : 16, cap = true) {
      let pos = [],
        uv = [],
        ix = [],
        m = n + 1;
      for (let [y, w, f, b, z = 0] of rings)
        for (let i = 0; i <= n; i++) {
          let t = (i / n) * PI * 2,
            s = sin(t),
            c = cos(t);
          pos.push(s * w, y, z + c * (c > 0 ? f : b));
          uv.push(i / n, y * 1.6);
        }
      for (let j = 0; j < rings.length - 1; j++)
        for (let i = 0; i < n; i++) {
          let p = j * m + i;
          ix.push(p, p + 1, p + m, p + 1, p + m + 1, p + m);
        }
      if (cap)
        for (let j of [0, rings.length - 1]) {
          let k = pos.length / 3,
            [y, , , , z = 0] = rings[j];
          pos.push(0, y, z);
          uv.push(0.5, y);
          for (let i = 0; i < n; i++) j ? ix.push(k, j * m + i, j * m + i + 1) : ix.push(k, i + 1, i);
        }
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      return g;
    }
    const orb = (k = 1) => new T.SphereGeometry(0.5, fine ? 18 * k : 10, fine ? 14 * k : 8),
      tube = (a, b, l) => new T.CylinderGeometry(a, b, l, fine ? 10 : 6),
      O = new T.Object3D();
    // Sammelt Teile und macht daraus ein Netz je Material
    function kit() {
      let sets = new Map();
      return {
        add(geo, color, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0, m = paint) {
          O.position.set(x, y, z);
          O.scale.set(w, h, d);
          O.rotation.set(rx, ry, rz);
          O.updateMatrix();
          let g = geo.clone().applyMatrix4(O.matrix);
          if (!g.attributes.color) {
            let c = new T.Color(color),
              n = g.attributes.position.count,
              a = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) {
              a[i * 3] = c.r;
              a[i * 3 + 1] = c.g;
              a[i * 3 + 2] = c.b;
            }
            g.setAttribute('color', new T.BufferAttribute(a, 3));
          }
          if (!sets.has(m)) sets.set(m, []);
          sets.get(m).push(g);
          return this;
        },
        done(parent) {
          for (let [m, list] of sets) {
            let pos = [],
              nor = [],
              col = [],
              uv = [],
              ix = [],
              at = 0;
            for (let g of list) {
              pos.push(...g.attributes.position.array);
              nor.push(...g.attributes.normal.array);
              col.push(...g.attributes.color.array);
              uv.push(...g.attributes.uv.array);
              let n = g.attributes.position.count;
              if (g.index) for (let i of g.index.array) ix.push(i + at);
              else for (let i = 0; i < n; i++) ix.push(i + at);
              at += n;
            }
            let g = new T.BufferGeometry();
            for (let [k, a, s] of [
              ['position', pos, 3],
              ['normal', nor, 3],
              ['color', col, 3],
              ['uv', uv, 2],
            ])
              g.setAttribute(k, new T.Float32BufferAttribute(a, s));
            g.setIndex(ix);
            let o = mesh(g, m, 0, 0, 0, parent);
            o.castShadow = false;
            o.userData.own = true;
          }
        },
      };
    }
    // Kopf: Kugel mit Kiefer, Wangen und Stirn; Farbe je Ecke für Wangenröte und Bartschatten
    function skull(o) {
      let g = orb(1.6),
        p = g.attributes.position,
        n = p.count,
        col = new Float32Array(n * 3),
        skin = new T.Color(o.skin),
        red = new T.Color(o.flush),
        beard = new T.Color(o.beard),
        c = new T.Color();
      for (let i = 0; i < n; i++) {
        let X = p.getX(i) * 2,
          Y = p.getY(i) * 2,
          Z = p.getZ(i) * 2,
          low = Math.max(0, -Y),
          front = Math.max(0, Z);
        let w = 0.112 * (1 + o.cheek * low * (1 - low) * 2.2 - 0.12 * Math.max(0, Y)),
          d = 0.125 * (Z > 0 ? 0.94 + 0.1 * low : 1.06);
        p.setXYZ(i, X * w * (1 + o.jaw * low * low * 0.9), Y * 0.152, Z * d + front * low * 0.012);
        let flush = Math.max(0, 1 - hypot(Math.abs(X) - 0.5, Y + 0.12) * 2.6) * front * 0.55,
          shade = Y < -0.3 && Z > -0.35 ? Math.min(1, (-0.3 - Y) * 3.5) * o.shade : 0;
        c.copy(skin).lerp(red, flush).lerp(beard, shade);
        c.toArray(col, i * 3);
      }
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    }
    // Haarschale: über der Haarlinie etwas grösser als der Kopf, darunter im Kopf versteckt
    function shell(c1, c2, line, thick) {
      let hair = orb(1.6),
        p = hair.attributes.position,
        c = new Float32Array(p.count * 3),
        dark = new T.Color(c1),
        grey = new T.Color(c2),
        e = new T.Color();
      for (let i = 0; i < p.count; i++) {
        let X = p.getX(i) * 2,
          Y = p.getY(i) * 2,
          Z = p.getZ(i) * 2,
          on = Math.max(0, Math.min(1, (Y - line(X, Y, Z)) * 7 + 0.5)),
          s = 0.84 + (0.16 + thick) * on;
        p.setXYZ(i, X * 0.112 * s, Y * 0.152 * s, Z * 0.13 * s);
        e.copy(dark)
          .lerp(grey, Math.abs(X) > 0.75 && Y < 0.25 ? 0.55 : (0.08 * ((i * 7) % 5)) / 2)
          .toArray(c, i * 3);
      }
      hair.setAttribute('color', new T.BufferAttribute(c, 3));
      hair.computeVertexNormals();
      return hair;
    }
    function eyes(k, o) {
      for (let s of [-1, 1]) {
        let X = s * 0.043,
          Y = 0.022,
          Z = 0.103;
        k.add(orb(), 0xf4efe6, X, Y, Z, 0.034, 0.022, 0.02)
          .add(orb(), o.iris, X, Y - 0.001, Z + 0.0078, 0.0155, 0.0165, 0.008)
          .add(orb(), 0x0d0b0a, X, Y - 0.001, Z + 0.0108, 0.0075, 0.0085, 0.004);
        // Lider und Tränensack
        k.add(orb(), o.lid, X, Y + 0.009, Z - 0.001, 0.041, 0.016, 0.026, 0.25).add(
          orb(),
          o.lid,
          X,
          Y - 0.0135,
          Z - 0.003,
          0.038,
          0.011,
          0.02,
        );
        // Braue aus kurzen Strichen
        for (let i = 0; i < 7; i++) {
          let t = i / 6;
          k.add(
            orb(),
            o.brow,
            s * (0.018 + t * 0.05),
            Y + 0.034 + sin(t * PI) * 0.0055 - t * 0.003,
            Z + 0.008 - t * t * 0.022,
            0.0165,
            0.0105,
            0.012,
            0,
            0,
            s * (0.22 - t * 0.62),
          );
        }
        k.add(orb(), o.skin, s * 0.116, -0.002, -0.008, 0.02, 0.062, 0.04, 0, s * -0.35, 0).add(
          orb(),
          o.flush,
          s * 0.121,
          -0.004,
          -0.004,
          0.01,
          0.036,
          0.022,
          0,
          s * -0.35,
          0,
        );
      }
      // Nase und Mund
      k.add(orb(), o.skin, 0, 0.004, 0.118, 0.026, 0.06, 0.03, -0.28)
        .add(orb(), o.skin, 0, -0.022, 0.128, 0.037, 0.03, 0.036)
        .add(orb(), o.skin, -0.017, -0.027, 0.119, 0.022, 0.021, 0.024)
        .add(orb(), o.skin, 0.017, -0.027, 0.119, 0.022, 0.021, 0.024);
    }
    function hand(k, skin, s, y, z) {
      k.add(orb(), skin, 0, y, z, 0.064, 0.092, 0.07, 0.15);
      for (let i = 0; i < 4; i++)
        k.add(
          tube(0.0105, 0.0095, 0.05),
          skin,
          s * -0.006,
          y - 0.052,
          z + 0.024 - i * 0.0175,
          1,
          1,
          1,
          0.35,
        ).add(orb(), skin, s * -0.008, y - 0.076, z + 0.016 - i * 0.0175, 0.02, 0.022, 0.02);
      k.add(tube(0.012, 0.0105, 0.05), skin, s * -0.02, y - 0.014, z + 0.038, 1, 1, 1, -0.55);
    }
    function build(kind) {
      let saba = kind == 'saba',
        group = new T.Group(),
        limbs = [],
        o = saba
          ? {
              skin: 0xd29a78,
              flush: 0xc26e55,
              beard: 0x80746c,
              shade: 0.5,
              cheek: 0.1,
              jaw: 0.08,
              iris: 0x4a3321,
              lid: 0xc68c6b,
              brow: 0x332e2c,
            }
          : {
              skin: 0xe2aa86,
              flush: 0xd37b62,
              beard: 0x9c8377,
              shade: 0.28,
              cheek: 0.15,
              jaw: 0.13,
              iris: 0x3d5a63,
              lid: 0xd59b78,
              brow: 0x2a211d,
            };
      let pants = saba ? 0x2f3b52 : 0x6a5a44,
        shoe = saba ? 0xe9e6df : 0x5b3d28,
        top = saba ? 0x7d2430 : 0x3f6fa8,
        shirt = saba ? paint : cloth,
        k = kit();
      // Rumpf: Saba mit viel Bauch, Ueli mit wenig
      let belly = saba ? 1 : 0.52,
        B = (y, w, f, b) => [
          y,
          w * (1 + 0.3 * belly * Math.exp(-(((y - 1) / 0.24) ** 2))),
          f + belly * 0.155 * Math.exp(-(((y - 1.02) / 0.17) ** 2)),
          b + 0.02 * belly,
        ];
      k.add(
        loft([
          B(0.882, 0.186, 0.128, 0.13),
          B(0.93, 0.198, 0.138, 0.128),
          B(1.02, 0.2, 0.145, 0.122),
          B(1.12, 0.198, 0.142, 0.124),
          B(1.22, 0.204, 0.14, 0.13),
          B(1.28, 0.208, 0.134, 0.132),
          [1.33, 0.208, 0.122, 0.124],
          [1.37, 0.19, 0.106, 0.112],
          [1.4, 0.155, 0.09, 0.1],
          [1.43, 0.1, 0.074, 0.085],
          [1.45, 0.07, 0.062, 0.07],
        ]),
        top,
        0,
        0,
        0,
        1,
        1,
        1,
        0,
        0,
        0,
        shirt,
      );
      k.add(
        loft([
          [0.79, 0.15, 0.11, 0.12],
          [0.84, 0.19 * (1 + 0.14 * belly), 0.125 + 0.04 * belly, 0.142],
          [0.885, 0.196 * (1 + 0.27 * belly), 0.134 + 0.1 * belly, 0.142],
        ]),
        pants,
      );
      k.add(
        loft(
          [
            [0.868, 0.199 * (1 + 0.25 * belly), 0.138 + 0.092 * belly, 0.146],
            [0.904, 0.201 * (1 + 0.29 * belly), 0.141 + 0.112 * belly, 0.146],
          ],
          undefined,
          false,
        ),
        saba ? 0x1c1a19 : 0x4b2f1d,
      ).add(cube, 0xcfb16a, 0, 0.886, 0.142 + 0.102 * belly, 0.042, 0.032, 0.012, 0, 0, 0, shiny);
      // Kragen und Knopfleiste
      for (let s of [-1, 1])
        k.add(
          cube,
          saba ? 0xe9dfd2 : 0x7ba3d0,
          s * 0.045,
          1.436,
          0.082,
          0.078,
          0.012,
          0.05,
          0.75,
          s * 0.5,
          s * -0.35,
        );
      k.add(cube, saba ? 0x6c1c27 : 0x35609a, 0, 1.3, saba ? 0.145 : 0.142, 0.034, 0.17, 0.01, -0.1);
      for (let i = 0; i < 3; i++)
        k.add(orb(), 0xf3eee2, 0, 1.245 + i * 0.052, 0.155 - i * 0.005, 0.011, 0.011, 0.006);
      if (!saba) k.add(cube, 0x3a689f, 0.095, 1.23, 0.139, 0.07, 0.075, 0.012, -0.06, 0.35);
      k.done(group);
      // Hals und Kopf
      let head = new T.Group();
      head.position.set(0, 1.47, 0.005);
      group.add(head);
      k = kit();
      k.add(
        loft([
          [-0.04, 0.07, 0.066, 0.072],
          [0.03, 0.064, 0.062, 0.068],
          [0.09, 0.066, 0.064, 0.07],
        ]),
        o.skin,
      );
      k.add(orb(), o.skin, 0, 0.052, 0.052, saba ? 0.135 : 0.15, 0.07, 0.1, 0.2);
      let H = 0.135,
        at = (geo, c, x, y, z, ...r) => k.add(geo, c, x, y + H, z + 0.006, ...r),
        face = {
          add(...r) {
            at(...r);
            return face;
          },
        };
      at(skull(o), 0, 0, 0, 0);
      eyes(face, o);
      if (saba) {
        // Breiter, etwas schiefer Mund mit Zahnstocher
        for (let i = -4; i <= 4; i++)
          at(
            orb(),
            0x8a4a40,
            i * 0.0092 + 0.004,
            -0.068 + i * i * 0.00075 + i * 0.0006,
            0.117 - i * i * 0.0008,
            0.0125,
            0.0075,
            0.012,
          );
        at(orb(), 0xbe7767, 0.003, -0.0735, 0.115, 0.042, 0.011, 0.016);
        at(tube(0.0016, 0.0011, 0.085), 0xe9d3a0, -0.05, -0.066, 0.142, 1, 1, 1, 1.25, 0, 0.72);
        // Falten neben der Nase
        for (let s of [-1, 1])
          at(orb(), 0xbd8463, s * 0.041, -0.046, 0.109, 0.007, 0.042, 0.012, 0.1, 0, s * 0.42);
        // Locken: viele kleine Ringe rund um den Kopf, an den Schläfen heller
        let r = (() => {
            let q = 7;
            return () => (q = (q * 16807) % 2147483647) / 2147483647;
          })(),
          curl = new T.TorusGeometry(0.0088, 0.0056, fine ? 5 : 3, fine ? 8 : 5),
          N = fine ? 900 : 330,
          tone = [0x2f2e30, 0x3c3b3d, 0x4b4a4c, 0x5d5c5e, 0x737274];
        at(
          shell(
            0x343335,
            0x6b6a6c,
            (X, Y, Z) => (Z > 0.1 ? 0.5 + 0.2 * Z - 0.12 * Math.abs(X) : Z > -0.3 ? -0.05 : -0.5),
            0.1,
          ),
          0,
          0,
          0,
          0,
        );
        for (let i = 0; i < N; i++) {
          let y = 1 - ((i + 0.5) / N) * 1.62,
            t = i * 2.39996,
            q = Math.sqrt(Math.max(0, 1 - y * y)),
            X = sin(t) * q,
            Z = cos(t) * q;
          // Gesicht und Nacken bleiben frei
          if (
            (Z > 0.16 && y < 0.36 + Z * 0.1) ||
            (y < -0.3 && Z > -0.25) ||
            (Math.abs(X) > 0.75 && y < -0.1 && Z > -0.2)
          )
            continue;
          let big = 1.02 + r() * 0.12,
            side = Math.abs(X) > 0.72 && y < 0.35;
          at(
            curl,
            side ? [0x8d8c8e, 0x777678, 0xa3a2a4][i % 3] : tone[Math.floor(r() * 5)],
            X * 0.142 * big,
            0.054 + y * 0.137 * big,
            -0.026 + Z * 0.139 * big,
            1.1 + r() * 0.5,
            1.1 + r() * 0.5,
            1.3,
            r() * 3,
            r() * 3,
            r() * 3,
          );
        }
      } else {
        // Kurzes dunkles Haar mit hoher Stirn
        at(
          shell(
            0x2b2320,
            0x6e6863,
            (X, Y, Z) =>
              Z > 0.1 ? 0.6 + 0.3 * Z - 0.28 * Math.abs(X) : Z > -0.35 ? 0.02 + (Z + 0.1) * 0.5 : -0.42,
            0.055,
          ),
          0,
          0,
          0,
          0,
        );
        // Dichter Schnauz aus Strähnen
        for (let s of [-1, 1])
          for (let i = 0; i < 9; i++) {
            let t = i / 8;
            at(
              orb(),
              [0x1d1714, 0x2a211c, 0x362b25][i % 3],
              s * (0.006 + t * 0.047),
              -0.045 - t * t * 0.014,
              0.127 - t * t * 0.024,
              0.021,
              0.024 * (1 - t * 0.5),
              0.021,
              0.1,
              0,
              s * (0.3 + t * 0.5),
            );
          }
        for (let i = -3; i <= 3; i++)
          at(
            orb(),
            0xa55a4c,
            i * 0.0085,
            -0.071 + i * i * 0.0011,
            0.115 - i * i * 0.0007,
            0.0125,
            0.0075,
            0.011,
          );
        at(orb(), 0xc98371, 0, -0.079, 0.112, 0.036, 0.0095, 0.014);
        // Goldene Brille: abgerundete Gläser, Steg und Bügel
        let ring = (s, y = 0.018) => {
          let pts = [];
          for (let i = 0; i < 24; i++) {
            let t = (i / 24) * PI * 2,
              q = 0.55,
              X = Math.sign(cos(t)) * Math.abs(cos(t)) ** q,
              Y = Math.sign(sin(t)) * Math.abs(sin(t)) ** q;
            pts.push(
              new T.Vector3(
                s * 0.0455 + X * 0.0345,
                y + Y * (0.0235 - 0.004 * (Y < 0 && X * s > 0)),
                0.1305 - Math.max(0, X * s) * 0.011,
              ),
            );
          }
          return new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), fine ? 40 : 24, 0.0021, 5, true);
        };
        for (let s of [-1, 1]) {
          at(ring(s), 0xe0b24c, 0, 0, 0, 1, 1, 1, 0, 0, 0, shiny);
          at(
            tube(0.0018, 0.0018, 0.13),
            0xe0b24c,
            s * 0.098,
            0.032,
            0.062,
            1,
            1,
            1,
            PI / 2 - 0.03,
            0,
            s * 0.3,
            shiny,
          );
        }
        for (let y of [0.03, 0.022])
          at(tube(0.0019, 0.0019, 0.026), 0xe0b24c, 0, y, 0.1325, 1, 1, 1, 0, 0, PI / 2, shiny);
      }
      k.done(head);
      for (let s of [-1, 1]) {
        let hip = new T.Group(),
          knee = new T.Group(),
          arm = new T.Group(),
          wide = saba ? 0.232 : 0.216;
        group.add(hip, arm);
        hip.add(knee);
        hip.position.set(s * 0.1, 0.9, 0);
        knee.position.y = -0.42;
        arm.position.set(s * wide, 1.372, -0.005);
        k = kit();
        k.add(
          loft(
            [
              [-0.47, 0.072, 0.076, 0.08],
              [-0.36, 0.08, 0.086, 0.088],
              [-0.18, 0.097, 0.102, 0.104],
              [-0.05, 0.108, 0.112, 0.118],
              [0.02, 0.1, 0.1, 0.11],
            ].map((r) => (saba ? [r[0], r[1] * 1.1, r[2] * 1.08, r[3] * 1.06] : r)),
          ),
          pants,
        );
        k.done(hip);
        k = kit();
        k.add(
          loft(
            [
              [-0.418, 0.072, 0.075, 0.084],
              [-0.4, 0.073, 0.074, 0.084],
              [-0.2, 0.073, 0.072, 0.082],
              [-0.03, 0.075, 0.077, 0.08],
              [0.03, 0.07, 0.072, 0.076],
            ].map((r) => (saba ? [r[0], r[1] * 1.1, r[2] * 1.1, r[3] * 1.08] : r)),
          ),
          pants,
        );
        // Schuh mit Sohle
        k.add(orb(), shoe, 0, -0.405, 0.03, 0.108, 0.1, 0.18)
          .add(orb(), shoe, 0, -0.418, 0.09, 0.104, 0.072, 0.16)
          .add(
            loft([
              [-0.457, 0.052, 0.168, 0.086, 0],
              [-0.44, 0.055, 0.172, 0.09, 0],
            ]),
            saba ? 0xffffff : 0x2b211b,
          );
        if (saba) k.add(cube, 0x7d2430, s * 0.052, -0.405, 0.04, 0.006, 0.022, 0.07, 0, 0, 0.1);
        k.done(knee);
        // Arm leicht angewinkelt: Ärmel, Unterarm, Hand
        k = kit();
        k.add(orb(), top, -s * 0.014, -0.03, 0, 0.132, 0.13, 0.142, 0, 0, 0, shirt);
        let L = saba ? -0.27 : -0.36;
        k.add(
          loft(
            [
              [L, 0.062, 0.064, 0.066, -0.002],
              [L + 0.02, 0.061, 0.063, 0.064],
              [-0.14, 0.063, 0.066, 0.068],
              [-0.05, 0.064, 0.068, 0.07],
              [-0.01, 0.054, 0.06, 0.062],
            ].map((r) => (saba ? [r[0], r[1] * 1.12, r[2] * 1.1, r[3] * 1.1, r[4]] : r)),
          ),
          top,
          0,
          0,
          0,
          1,
          1,
          1,
          0,
          0,
          0,
          shirt,
        );
        if (saba)
          k.add(
            loft(
              [
                [L - 0.006, 0.0705, 0.072, 0.074],
                [L + 0.012, 0.0705, 0.072, 0.074],
              ],
              undefined,
              false,
            ),
            0xe9dfd2,
          );
        else
          k.add(
            loft(
              [
                [L - 0.012, 0.066, 0.068, 0.07],
                [L + 0.022, 0.066, 0.068, 0.07],
              ],
              undefined,
              false,
            ),
            0x7ba3d0,
          );
        k.add(
          loft([
            [-0.535, 0.03, 0.033, 0.03, 0.05],
            [-0.47, 0.037, 0.041, 0.039, 0.036],
            [-0.38, 0.046, 0.05, 0.049, 0.014],
            [-0.27, 0.05, 0.053, 0.054, 0],
            [-0.2, 0.048, 0.05, 0.052, 0],
          ]),
          o.skin,
        );
        hand(k, o.skin, s, -0.578, 0.058);
        if (s > 0)
          k.add(
            loft(
              [
                [-0.5, 0.037, 0.04, 0.038, 0.044],
                [-0.475, 0.039, 0.043, 0.041, 0.038],
              ],
              undefined,
              false,
            ),
            saba ? 0xc9ced2 : 0x3a2a1e,
            0,
            0,
            0,
            1,
            1,
            1,
            0,
            0,
            0,
            saba ? shiny : paint,
          ).add(orb(), saba ? 0x1f2a33 : 0xf1ead8, 0.039, -0.487, 0.042, 0.012, 0.034, 0.034);
        k.done(arm);
        limbs.push({ hip, knee, arm, s });
      }
      return { parts: [...group.children], limbs, head };
    }
    figureKit = { loft, orb, tube, kit, skull, shell, eyes, hand, paint, shiny, fine };
    // Figur wechseln: Inhalt der bisherigen Spielfigur ersetzen, der Schatten bleibt
    const made = {};
    chooseCharacter = (kind) => {
      if (!CHARACTERS[kind]) kind = 'saba';
      character = kind;
      try {
        localStorage.setItem('figur', kind);
      } catch {}
      let f = (made[kind] ||= build(kind)),
        g = hero.group;
      for (let c of [...g.children]) if (c.material !== blob) g.remove(c);
      g.add(...f.parts);
      hero.limbs = f.limbs;
      heroHead = f.head;
      document.documentElement.classList.toggle('boxer', kind == 'saba');
    };
    let stored;
    try {
      stored = localStorage.getItem('figur');
    } catch {}
    chooseCharacter(stored || 'saba');
    // Boxen: nur Saba, nur zu Fuss. Getroffene taumeln und rennen davon, niemand wird verletzt
    const OUCH = [
        'Aua! Spinnsch?!',
        'Hey! Wa söll da?!',
        'Uiii, i gang jo scho!',
        'Hilfe, en Boxer!',
        'Aua, mini Nase!',
        'Sapperlott, da hett gsesse!',
        'Also hallo?!',
      ],
      GRUMBLE = ['Prcc …', 'Prrrcc.', 'Prc, prc …', 'Hmpf. Prcc!'],
      HELLO = ['Hoi zäme!', 'Grüezi!', 'Schöne Tag mitenand!', 'Isch das schö do, gäll!'];
    const stars = new T.Group(),
      starShape = new T.Shape();
    for (let i = 0; i < 10; i++) {
      let r = i % 2 ? 0.045 : 0.105,
        t = (i * PI) / 5;
      starShape[i ? 'lineTo' : 'moveTo'](sin(t) * r, cos(t) * r);
    }
    const starGeo = new T.ShapeGeometry(starShape),
      starMat = new T.MeshBasicMaterial({ color: 0xffd94a, side: T.DoubleSide });
    for (let i = 0; i < 5; i++)
      mesh(starGeo, starMat, sin(i * PI * 0.4) * 0.3, 0, cos(i * PI * 0.4) * 0.3, stars).castShadow = false;
    stars.visible = false;
    S.add(stars);
    let landed = false,
      runners = new Set(),
      dizzy = null,
      nextMutter = 35 + Math.random() * 40;
    punch = () => {
      if (
        character != 'saba' ||
        game.drive ||
        hop ||
        punching > 0 ||
        !document.getElementById('big').hidden ||
        archive.open ||
        info.open
      )
        return;
      punching = 0.5;
      landed = false;
      if (typeof playing == 'function' && playing())
        burst(sfxBus, audio.currentTime, 0.12, 0.12, 'bandpass', 900, 0.7);
    };
    function strike() {
      let best = null,
        d = 1.9;
      for (let p of people) {
        if (!p.group.visible || p.out) continue;
        let g = p.group.position,
          dx = g.x - game.x,
          dz = g.z - game.z,
          l = hypot(dx, dz);
        if (l < d && (dx * sin(game.a) - dz * cos(game.a)) / (l || 1) > 0.55) {
          d = l;
          best = p;
        }
      }
      if (!best) return;
      let g = best.group.position,
        A = atan2(g.x - game.x, -(g.z - game.z));
      if (best.ox === undefined) evade(best, g.x, g.z, 0, 0, 0);
      best.out = { t: 0, a: A + (Math.random() - 0.5) * 0.5 };
      best.vy = 2.1;
      runners.add(best);
      dizzy = best;
      const ouch = OUCH[Math.floor(Math.random() * OUCH.length)];
      speak(best, ouch);
      sayLine(ouch, g.x, g.z, 30);
      if (typeof playing == 'function' && playing()) {
        let t = audio.currentTime;
        burst(sfxBus, t, 0.1, 0.5, 'lowpass', 700);
        tone(sfxBus, 'sine', 170, t, 0.12, 0.4, { to: 60 });
        tone(sfxBus, 'triangle', 900, t + 0.02, 0.25, 0.06, { to: 1500 });
      }
    }
    function mutter() {
      let now = typeof playing == 'function' && playing(),
        t = now && audio.currentTime;
      if (character == 'saba') {
        speak(hero, GRUMBLE[Math.floor(Math.random() * GRUMBLE.length)]);
        if (now) {
          for (let i = 0; i < 7; i++)
            tone(sfxBus, 'sawtooth', 92 - i * 2, t + 0.06 + i * 0.033, 0.016, 0.1, { lp: 620, r: 0.012 });
          burst(sfxBus, t, 0.05, 0.12, 'lowpass', 500);
          burst(sfxBus, t + 0.31, 0.17, 0.09, 'bandpass', 4300, 1.2);
        }
      } else {
        const hello = HELLO[Math.floor(Math.random() * HELLO.length)];
        speak(hero, hello);
        sayLine(hello, game.x, game.z, 30, () => [game.x, game.z]);
      }
    }
    // On request with the key P: Saba grumbles, Ueli greets. Not faster than one line per second
    const MUTTER_PAUSE_MS = 900;
    let lastMutter = -MUTTER_PAUSE_MS;
    mutterNow = () => {
      if (
        game.drive ||
        starting ||
        !document.getElementById('big').hidden ||
        archive.open ||
        info.open ||
        settings.open
      )
        return;
      const now = performance.now();
      if (now - lastMutter < MUTTER_PAUSE_MS) return;
      lastMutter = now;
      nextMutter = Math.max(nextMutter, 20);
      mutter();
    };
    // Jedes Bild nach moveHero
    game.heroStep = (dt) => {
      if (heroHead)
        heroHead.rotation.set(
          0.03 * sin(cityTime * 0.0011) -
            (game.drive ? 0 : Math.max(-0.35, Math.min(0.35, -game.pitch * 0.5))),
          0.16 * sin(cityTime * 0.00043) * sin(cityTime * 0.0017),
          0,
        );
      if (punching > 0) {
        punching -= dt;
        let t = 1 - Math.max(0, punching) / 0.5,
          out = t < 0.25 ? -t * 1.6 : t < 0.45 ? -0.4 + (t - 0.25) * 7 : Math.max(0, 1 - (t - 0.45) * 1.9),
          arm = hero.limbs[0].arm;
        arm.rotation.x = -1.62 * Math.min(1, Math.max(0, out) * 1.3) + (out < 0 ? 0.9 * -out : 0);
        arm.rotation.z = -0.16 * Math.max(0, out);
        arm.position.z = -0.005 + 0.16 * Math.max(0, out);
        hero.group.rotation.y += 0.35 * out;
        if (!landed && t > 0.4) {
          landed = true;
          strike();
        }
        if (punching <= 0) {
          arm.rotation.z = 0;
          arm.position.z = -0.005;
        }
      }
      for (let p of runners) {
        let o = p.out;
        o.t += dt;
        if (o.t > 4.2 || (!p.group.visible && o.t > 1)) {
          p.out = null;
          p.scare = 0;
          runners.delete(p);
          if (dizzy === p) dizzy = null;
          continue;
        }
        let g = p.group.position;
        if (o.t < 0.75) p.scare = 0.45;
        else {
          p.scare = 1;
          let s = 4.4 * dt,
            ok = (q) =>
              gapAt(g.x + sin(q) * 0.7, g.z - cos(q) * 0.7) > 0.3 &&
              !hit(g.x + sin(q) * 0.9, g.z - cos(q) * 0.9);
          for (let w of [0, 0.6, -0.6, 1.3, -1.3])
            if (ok(o.a + w)) {
              o.a += w * Math.min(1, dt * 6);
              p.ox += sin(o.a + w) * s;
              p.oz -= cos(o.a + w) * s;
              break;
            }
        }
        p.face = o.t < 0.75 ? atan2(game.x - g.x, game.z - g.z) : PI - o.a;
        p.stride = (p.stride || 0) + (o.t > 0.75 ? dt * 13 : 0);
      }
      stars.visible = !!dizzy && dizzy.out.t < 1.7;
      if (stars.visible) {
        let g = dizzy.group.position;
        stars.position.set(g.x, g.y + 1.95, g.z);
        stars.rotation.y += dt * 5;
        for (let c of stars.children) c.rotation.y = -stars.rotation.y - game.a;
      }
      if (!game.drive && dt) {
        nextMutter -= dt;
        if (nextMutter < 0) {
          nextMutter = 50 + Math.random() * 80;
          mutter();
        }
      }
    };
    // Taumeln: nach dem Treffer kippt die Person nach hinten und fängt sich
    stagger = (p) => {
      let t = p.out.t;
      if (t < 0.75)
        p.group.rotateX(-0.42 * sin((t / 0.75) * PI)).rotateZ(0.14 * sin(t * 17) * (1 - t / 0.75));
    };
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code == 'KeyB') punch();
      if (e.code == 'KeyP') mutterNow();
    });
  }
}
