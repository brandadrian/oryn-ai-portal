// SANGAL ONE · Bäume aus Stamm und Blattbüscheln
import * as T from 'three';
import { game } from '../core/state.js';
import { S, cos, rand, sin, tex } from '../core/renderer.js';
import { measured } from '../core/loaded-data.js';
import { dice } from './facades.js';

export let leafMat;
export const collisions = [];
export const leafClear = { value: 0 };
export function crownGeo(r) {
  let pos = [],
    nor = [],
    uv = [],
    V = () => new T.Vector3();
  let lobes = [[0, 0.08, 0, 0.72]];
  for (let i = 0; i < 7; i++) {
    let a = i * 2.4 + r(),
      y = -0.4 + i * 0.17 + r() * 0.1,
      q = 0.62 - Math.max(0, y) * 0.45;
    lobes.push([cos(a) * q, y, sin(a) * q, 0.36 + r() * 0.14]);
  }
  for (let [lx, ly, lz, lr] of lobes)
    for (let i = 0, m = lr > 0.6 ? 26 : 11; i < m; i++) {
      let y = 1 - (2 * (i + 0.5)) / m,
        a = i * 2.39996 + r(),
        q = Math.sqrt(1 - y * y),
        d = lr * (0.75 + r() * 0.35),
        c = new T.Vector3(lx + cos(a) * q * d, ly + y * d, lz + sin(a) * q * d),
        n = new T.Vector3(cos(a) * q, y, sin(a) * q).multiplyScalar(0.6).add(c).normalize(),
        s = 0.2 + r() * 0.13;
      let t = V()
          .set(r() - 0.5, r() - 0.5, r() - 0.5)
          .cross(n)
          .normalize(),
        b = V().crossVectors(n, t);
      n.y += 0.35;
      n.normalize();
      let tilt = r() * 0.9 - 0.45;
      b.addScaledVector(n, tilt).normalize();
      for (let [e, f] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        let p = c
          .clone()
          .addScaledVector(t, e * s)
          .addScaledVector(b, f * s);
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        uv.push((e + 1) / 2, (f + 1) / 2);
      }
    }
  let g = new T.BufferGeometry();
  for (let [k, a, m] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(a, m));
  return g;
}
// Vermessene Standorte [x,z,Höhe,Kronenradius]
export function plantTrees() {
  let list = measured.trees;
  let cells = new Map(),
    r = dice(77),
    O = new T.Object3D(),
    c = new T.Color();
  for (let t of list) {
    let k = Math.floor(t[0] / 130) + ',' + Math.floor(t[1] / 130) + ',' + Math.floor(r() * 2);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(t);
  }
  let crowns = [crownGeo(r), crownGeo(r)],
    trunk = new T.CylinderGeometry(0.5, 0.8, 1, 7),
    bark = new T.MeshLambertMaterial({ color: 0x6b5a48 });
  for (let [k, ts] of cells) {
    let crown = new T.InstancedMesh(crowns[+k.at(-1)], leafMat, ts.length),
      stem = new T.InstancedMesh(trunk, bark, ts.length);
    ts.forEach(([x, z, h, w], i) => {
      let y = game.ground(x, z),
        free = Math.min(3.4, h * 0.3),
        ry = (h - free) / 2;
      O.position.set(x, y + free + ry * 0.94, z);
      O.rotation.set(0, r() * 7, 0);
      O.scale.set(w * 1.02, ry, w * 1.02);
      O.updateMatrix();
      crown.setMatrixAt(i, O.matrix);
      c.setHSL(0.24 + r() * 0.05, 0.5 + r() * 0.16, 0.4 + r() * 0.12);
      crown.setColorAt(i, c);
      let d = 0.16 + h * 0.017;
      O.position.set(x, y + (free + ry * 0.7) / 2 - 0.2, z);
      O.scale.set(d, free + ry * 0.7 + 0.4, d);
      O.updateMatrix();
      stem.setMatrixAt(i, O.matrix);
      collisions.push([x, z, d * 0.8]);
    });
    for (let o of [crown, stem]) {
      o.castShadow = o.receiveShadow = true;
      o.computeBoundingSphere();
      S.add(o);
    }
    crown.receiveShadow = false;
  }
}
export function setup() {
  leafMat = new T.MeshLambertMaterial({
    alphaTest: 0.45,
    side: T.DoubleSide,
    map: tex(256, 256, (g) => {
      g.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 210; i++) {
        let a = rand() * 7,
          d = Math.sqrt(rand()) * 104,
          X = 128 + d * cos(a),
          Y = 128 + d * sin(a),
          l = 120 + rand() * 110;
        g.save();
        g.translate(X, Y);
        g.rotate(rand() * 7);
        g.fillStyle = `rgb(${(l * 0.86) | 0},${l | 0},${(l * 0.6) | 0})`;
        g.beginPath();
        g.ellipse(0, 0, 15 + rand() * 7, 7 + rand() * 3, 0, 0, 7);
        g.fill();
        g.fillStyle = '#00000022';
        g.fillRect(-15, -0.7, 30, 1.4);
        g.restore();
      }
    }),
  });
  // Laub zwischen Kamera und Spielfigur ausblenden, mit weichem gerastertem Übergang
  leafMat.onBeforeCompile = (s) => {
    s.uniforms.leafClear = leafClear;
    s.fragmentShader =
      'uniform float leafClear;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        '#include <alphatest_fragment>\nif(smoothstep(leafClear,leafClear+2.5,vFogDepth)<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;',
      );
    // Beidseitig gleich beleuchten: Normalen zeigen vom Kronenmittelpunkt weg
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
    );
  };
}
