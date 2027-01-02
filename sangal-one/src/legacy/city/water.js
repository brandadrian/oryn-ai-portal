// SANGAL ONE · Gewässer: echte Wasserflächen für alle Flächen der Art "water" in den Kacheln (Weiher, Becken)
// Flacher Wasserspiegel auf Uferhöhe, Ufer leicht vertieft, sanfte Wellen und Glanz im Shader, Wasser sperrt den Weg, stehende Stege (Decks) bleiben begehbar
import * as T from 'three';
import { game } from '../core/state.js';
import { C, PI, R, S, cos, grain, hypot, mat, mesh, rand, sin, sky, tex } from '../core/renderer.js';
import { DETAIL } from '../core/quality/levels.js';
import { districts, tileHeight, tileKey } from './districts.js';
import { paintHooks, tileHooks } from './district-build.js';

export let waterShore, waterInside, waterDeck;
export function setup() {
  {
    // Spiegelung ohne zweiten Bilddurchgang: unter dem Wasserspiegel stehen gespiegelte Kopien von Ufer, Bäumen, Holzbauten und Himmel (gleiche Geometrie),
    // der Boden ist an der Wasserfläche ausgespart und das Wasser liegt als dunkles, halb durchsichtiges Grün darüber
    const waterTime = { value: 0 },
      SHEEN = [0.62, 0.72, 0.78];
    const waterMat = new T.MeshStandardMaterial({
      color: 0x223022,
      roughness: 0.22,
      metalness: 0,
      transparent: true,
    });
    waterMat.onBeforeCompile = (s) => {
      s.uniforms.waterTime = waterTime;
      s.vertexShader =
        'varying vec3 vW;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;',
        );
      s.fragmentShader =
        'uniform float waterTime;varying vec3 vW;\n' +
        s.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
vec2 q=vW.xz;float tm=waterTime;
vec2 wd=vec2(sin(q.x*.9+tm*.8+sin(q.y*.5+tm*.5)*1.3)+sin(q.y*1.7-tm*1.1+q.x*.3)*.6,cos(q.y*.8-tm*.7+sin(q.x*.6)*1.2)+cos(q.x*1.9+tm*.9)*.6);
wd+=vec2(sin(q.x*4.3+q.y*2.1+tm*1.9),cos(q.y*5.1-q.x*1.7-tm*1.6))*.35;
normal=normalize(normal+(viewMatrix*vec4(wd.x,0.,wd.y,0.)).xyz*.035);`,
          )
          .replace(
            '#include <opaque_fragment>',
            `#include <opaque_fragment>
float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2),rip=(wd.x+wd.y)*.5;
gl_FragColor.rgb+=vec3(${SHEEN})*(.02+.1*fr)*smoothstep(.7,1.9,rip);
gl_FragColor.a=clamp(.8-.42*fr+.05*rip,.3,.86);`,
          );
    };
    // Reihenfolge: zuerst Himmel und Spiegelbilder, dann die Blende (nur Tiefe) auf dem Wasserspiegel, damit die Stadt unter dem Weiher verdeckt bleibt, zuletzt das Wasser
    const waterGate = new T.MeshBasicMaterial({
      color: 0xa9bccb,
      fog: false,
      colorWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 2,
    });
    // Gespiegelte Werkstoffe zeigen nur, was über dem Spiegel stünde
    R.localClippingEnabled = true;
    const mirrorMats = new Map();
    function mirrorMat(m, level) {
      let k = m.uuid + level,
        c = mirrorMats.get(k);
      if (!c) {
        c = m.clone();
        c.onBeforeCompile = m.onBeforeCompile;
        c.customProgramCacheKey = m.customProgramCacheKey;
        c.clippingPlanes = [new T.Plane(new T.Vector3(0, -1, 0), level)];
        mirrorMats.set(k, c);
      }
      return c;
    }
    const mirrors = [];
    // Himmel gespiegelt: obere Halbkugel mit denselben Bildkoordinaten
    const skyGeo = new T.SphereGeometry(870, 48, 18, 0, PI * 2, 0, PI / 2);
    {
      let u = skyGeo.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setY(i, 0.5 + u.getY(i) * 0.5);
    }
    const waterSky = new T.Mesh(skyGeo, sky.material);
    waterSky.visible = false;
    waterSky.frustumCulled = false;
    waterSky.renderOrder = -4;
    S.add(waterSky);
    // Einmal je Bild: nur das nächste Gewässer spiegelt
    let mirrorFrame = -1;
    function mirrorStep() {
      let f = R.info.render.frame;
      if (f === mirrorFrame) return;
      mirrorFrame = f;
      waterTime.value = performance.now() / 1000;
      let best = 170,
        level = null;
      for (let m of mirrors) {
        let d = hypot(
          Math.max(m.b[0] - C.position.x, 0, C.position.x - m.b[1]),
          Math.max(m.b[2] - C.position.z, 0, C.position.z - m.b[3]),
        );
        if (d < best && C.position.y > m.level) {
          best = d;
          level = m.level;
        }
      }
      for (let m of mirrors) m.g.visible = m.level === level;
      waterSky.visible = level !== null;
      waterGate.colorWrite = level === null;
      if (level !== null) {
        waterSky.position.set(sky.position.x, 2 * level - sky.position.y, sky.position.z);
        waterSky.rotation.y = sky.rotation.y;
        waterSky.scale.set(sky.scale.x * 0.98, -sky.scale.y * 0.98, sky.scale.z * 0.98);
      }
    }
    function mirrorTile(t, w) {
      let xs = w.outer.map((p) => p[0]),
        zs = w.outer.map((p) => p[1]),
        b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)],
        L = w.level,
        g = new T.Group();
      g.position.y = 2 * L;
      g.scale.y = -1;
      g.visible = false;
      let add = (o) => {
        o.castShadow = o.receiveShadow = false;
        o.userData.shared = true;
        o.renderOrder = -3;
        g.add(o);
      };
      // Ufer und Hang
      {
        let src = t.floor.geometry,
          ix = src.index.array,
          y = src.attributes.position,
          px = y,
          keep = [];
        for (let i = 0; i < ix.length; i += 3)
          if (
            Math.max(y.getY(ix[i]), y.getY(ix[i + 1]), y.getY(ix[i + 2])) > L + 0.05 &&
            !inside(
              w.outer,
              (px.getX(ix[i]) + px.getX(ix[i + 1]) + px.getX(ix[i + 2])) / 3,
              (px.getZ(ix[i]) + px.getZ(ix[i + 1]) + px.getZ(ix[i + 2])) / 3,
            )
          )
            keep.push(ix[i], ix[i + 1], ix[i + 2]);
        let c = new T.BufferGeometry();
        for (let k of ['position', 'normal', 'uv']) c.setAttribute(k, src.attributes[k]);
        c.setIndex(keep);
        let m = new T.MeshLambertMaterial({
          map: t.coarse,
          clippingPlanes: [new T.Plane(new T.Vector3(0, -1, 0), L)],
        });
        t.coarse.addEventListener('dispose', () => m.dispose());
        let o = new T.Mesh(c, m);
        add(o);
        o.userData.shared = false;
      }
      let copy = (o) => {
        if (o.isInstancedMesh) {
          let c = new T.InstancedMesh(o.geometry, mirrorMat(o.material, L), 0);
          c.instanceMatrix = o.instanceMatrix;
          c.instanceColor = o.instanceColor;
          c.count = o.count;
          add(c);
        } else if (o.isMesh) add(new T.Mesh(o.geometry, mirrorMat(o.material, L)));
      };
      // Häuser der Kachel und alles von Hand Gebaute
      for (let o of t.group.children) {
        if (o === t.floor || o.isInstancedMesh || o.userData.water) continue;
        if (o.isGroup) {
          if (!o.userData.mirror) for (let c of o.children) if (c.isMesh) copy(c);
        } else if (DETAIL.big) copy(o);
      }
      // Bäume: am Ufer mit Laub, weiter weg die einfachen
      if (t.leaves) {
        let near = [],
          far = [],
          M = new T.Matrix4(),
          c = new T.Color();
        t.trees.forEach(([a, d], i) => {
          let D = edgeDist(w.outer, t.cx + a / 100, t.cz + d / 100);
          (D < DETAIL.mirror ? near : far).push(i);
        });
        for (let [o, list] of [
          [t.leaves.near, near],
          [t.leaves.stem, near],
          [t.leaves.far, far],
        ])
          if (list.length) {
            let n = new T.InstancedMesh(o.geometry, mirrorMat(o.material, L), list.length);
            list.forEach((i, k) => {
              o.getMatrixAt(i, M);
              n.setMatrixAt(k, M);
              if (o.instanceColor) {
                o.getColorAt(i, c);
                n.setColorAt(k, c);
              }
            });
            add(n);
          }
      }
      g.userData.mirror = true;
      t.group.add(g);
      let e = { g, b, level: L };
      mirrors.push(e);
      t.coarse.addEventListener('dispose', () => mirrors.splice(mirrors.indexOf(e), 1));
    }
    // Uferrand: gemauert am Mannenweier, sonst niedrige Erdkante; folgt dem vermessenen Ring, an Kachelgrenzen offen
    const rimStone = mat(
        tex(256, 128, (g, f) => {
          f(0, 0, 256, 128, '#a5a197');
          for (let i = 0; i < 26; i++)
            f(
              rand() * 256,
              rand() * 128,
              20 + rand() * 50,
              6 + rand() * 24,
              rand() < 0.5 ? '#8b877d40' : '#bab6ab40',
            );
          for (let x of [0, 128]) f(x, 0, 2, 128, '#5f5b5266');
          for (let i = 0; i < 22; i++)
            f(rand() * 256, 60 + rand() * 68, 20 + rand() * 50, 3 + rand() * 12, '#56583f30');
          grain(g, 26);
        }),
        0xdedad0,
      ),
      rimEarth = mat(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#6b6a45');
          for (let i = 0; i < 80; i++)
            f(
              rand() * 128,
              rand() * 128,
              4 + rand() * 14,
              2 + rand() * 6,
              ['#7d8a4a55', '#4d482f66', '#8d8460' + '44'][i % 3],
            );
          grain(g, 40);
        }),
      );
    const STONED = [[640, 430]],
      NO_RIM = [
        [703, 360, 2.6],
        [706, 363, 2.6],
        [709, 366, 2.6],
        [712, 369.5, 2.6],
        [714.5, 373.5, 2.6],
        [716, 378, 2.6],
        [717.5, 382, 2.6],
        [718.5, 386, 2.4],
      ]; // dort steht das Badehaus im Wasser
    function rim(t, w) {
      let p = w.outer,
        n = p.length,
        s = area(p) > 0 ? 1 : -1,
        stone = STONED.some(
          ([X, Z]) => hypot(Math.max(...p.map((q) => q[0])) - X, 0) < 130 && Math.abs(w.level - 101) < 1.5,
        ),
        pos = [],
        uv = [],
        at = 0,
        h = districts.tile / 2;
      let edge = (a, b) =>
        [
          [0, t.cx - h],
          [0, t.cx + h],
          [1, t.cz - h],
          [1, t.cz + h],
        ].some(([k, v]) => Math.abs(a[k] - v) < 0.06 && Math.abs(b[k] - v) < 0.06);
      let N = p.map((q, i) => {
        let a = p[(i + n - 1) % n],
          b = p[(i + 1) % n],
          e = [q[1] - a[1], a[0] - q[0]],
          f = [b[1] - q[1], q[0] - b[0]],
          le = hypot(...e) || 1,
          lf = hypot(...f) || 1;
        if (edge(a, q)) ((e = f), (le = lf));
        if (edge(q, b)) ((f = e), (lf = le));
        let v = [e[0] / le + f[0] / lf, e[1] / le + f[1] / lf],
          l = hypot(...v) || 1;
        return [(v[0] / l) * s, (v[1] / l) * s];
      });
      let wide = stone ? 0.5 : 0.3,
        top = (q, v) =>
          Math.min(
            w.level + (stone ? 0.5 : 0.9),
            Math.max(
              w.level + (stone ? 0.24 : 0.08),
              tileHeight(t, q[0] + v[0] * wide * 1.4, q[1] + v[1] * wide * 1.4) + (stone ? 0.1 : 0.03),
            ),
          );
      for (let i = 0; i < n; i++) {
        let a = p[i],
          b = p[(i + 1) % n],
          l = hypot(a[0] - b[0], a[1] - b[1]);
        if (
          edge(a, b) ||
          l < 0.01 ||
          NO_RIM.some(([X, Z, r]) => hypot((a[0] + b[0]) / 2 - X, (a[1] + b[1]) / 2 - Z) < r)
        )
          continue;
        let va = N[i],
          vb = N[(i + 1) % n],
          ya = top(a, va),
          yb = top(b, vb),
          P = (q, v, d, y) => [q[0] + v[0] * d, y, q[1] + v[1] * d],
          u0 = at / 2,
          u1 = (at + l) / 2;
        at += l;
        let face = (A, B, D, E, v0, v1) => {
          pos.push(...A, ...B, ...D, ...A, ...D, ...E);
          uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
        };
        face(
          P(a, va, -0.14, w.level - 0.9),
          P(b, vb, -0.14, w.level - 0.9),
          P(b, vb, -0.1, yb),
          P(a, va, -0.1, ya),
          0,
          0.55,
        );
        face(P(a, va, -0.1, ya), P(b, vb, -0.1, yb), P(b, vb, wide, yb), P(a, va, wide, ya), 0.55, 0.9);
        if (stone)
          face(
            P(a, va, wide, ya),
            P(b, vb, wide, yb),
            P(b, vb, wide + 0.02, yb - 0.6),
            P(a, va, wide + 0.02, ya - 0.6),
            0.9,
            1,
          );
      }
      if (!pos.length) return;
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      let o = mesh(g, stone ? rimStone : rimEarth, 0, 0, 0, t.group);
      o.castShadow = false;
      o.userData.water = true;
    }
    // Boden an der Wasserfläche aussparen
    paintHooks.push((t, g, phase) => {
      if (!phase || !t.water?.length) return;
      g.fillStyle = '#55524a';
      for (let [X, Z, q] of NO_RIM) {
        g.beginPath();
        g.arc(X - t.cx, Z - t.cz, q, 0, 7);
        g.fill();
      }
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      g.beginPath();
      for (let w of t.water)
        for (let r of [w.outer, ...w.holes]) {
          for (let [X, Z] of r) g.lineTo(X - t.cx, Z - t.cz);
          g.closePath();
        }
      g.fill('evenodd');
      g.restore();
    });
    // Pegel bekannter Gewässer: gleiche Höhe über Kachelgrenzen hinweg (Ringe sind an der Kachel abgeschnitten)
    const known = [];
    const ringWorld = (t, r) => {
      let o = [];
      for (let i = 0; i < r.length; i += 2) o.push([t.cx + r[i] / 100, t.cz + r[i + 1] / 100]);
      return o;
    };
    const area = (p) => {
      let a = 0;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
      return a / 2;
    };
    const inside = (p, X, Z) => {
      let c = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        let [u, w] = p[i],
          [r, s] = p[j];
        if (w > Z != s > Z && X < ((r - u) * (Z - w)) / (s - w) + u) c = !c;
      }
      return c;
    };
    const edgeDist = (p, X, Z) => {
      let m = 1e9;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        let [a, b] = p[j],
          [c, d] = p[i],
          dx = c - a,
          dz = d - b,
          k = Math.max(0, Math.min(1, ((X - a) * dx + (Z - b) * dz) / (dx * dx + dz * dz || 1)));
        m = Math.min(m, hypot(a + dx * k - X, b + dz * k - Z));
      }
      return m;
    };
    // Wasserflächen einer Kachel: [{outer, holes, level}]
    function waterOf(t) {
      let out = [];
      for (let [kind, rings] of t.areas) {
        if (kind != 'water' || !rings.length) continue;
        let list = rings
            .map((r) => ringWorld(t, r))
            .filter((p) => p.length > 2)
            .sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))),
          outer = list[0];
        if (!outer) continue;
        let holes = list.slice(1).filter((h) => inside(outer, ...h[0])),
          level = 1e9,
          hit = null;
        for (let [X, Z] of outer) level = Math.min(level, tileHeight(t, X, Z));
        for (let k of known) {
          if (
            outer.some(([X, Z]) => k.pts.some(([u, w]) => Math.abs(u - X) < 1.5 && Math.abs(w - Z) < 1.5))
          ) {
            hit = k;
            break;
          }
        }
        if (hit) level = hit.level;
        else known.push({ pts: outer, level });
        if (hit) hit.pts = hit.pts.concat(outer);
        out.push({ outer, holes, level });
      }
      return out;
    }
    tileHooks.push((t, phase) => {
      if (phase == 0) {
        t.water = waterOf(t);
        if (!t.water.length) return;
        // Gelände: im Wasser vertiefen, am Rand mindestens bis knapp unter den Spiegel heben
        let { step, n } = districts;
        for (let w of t.water) {
          let xs = w.outer.map((p) => p[0]),
            zs = w.outer.map((p) => p[1]),
            x0 = Math.min(...xs) - 7,
            x1 = Math.max(...xs) + 7,
            z0 = Math.min(...zs) - 7,
            z1 = Math.max(...zs) + 7;
          for (let j = 0; j < n; j++)
            for (let i = 0; i < n; i++) {
              let X = t.x0 + i * step,
                Z = t.z0 + j * step;
              if (X < x0 || X > x1 || Z < z0 || Z > z1) continue;
              let k = j * n + i,
                h = t.ground[k] / 100,
                wet = inside(w.outer, X, Z) && !w.holes.some((q) => inside(q, X, Z));
              if (wet) t.ground[k] = Math.round(Math.min(h, w.level - 0.8) * 100);
              else if (h < w.level - 0.15 && edgeDist(w.outer, X, Z) < 6)
                t.ground[k] = Math.round((w.level - 0.15) * 100);
            }
        }
      } else if (t.water?.length) {
        let pos = [];
        for (let w of t.water) {
          let pts = [...w.outer, ...w.holes.flat()],
            V = (p) => p.map(([x, z]) => new T.Vector2(x, z));
          for (let tr of T.ShapeUtils.triangulateShape(V(w.outer), w.holes.map(V))) {
            let [A, B, D] = tr.map((i) => pts[i]);
            if ((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) > 0) tr.reverse(); // Oberseite nach oben
            for (let i of tr) {
              let [x, z] = pts[i];
              pos.push(x, w.level, z);
            }
          }
          // Wasser sperrt den Weg
          let xs = w.outer.map((p) => p[0]),
            zs = w.outer.map((p) => p[1]);
          t.solids.push([
            Math.min(...xs),
            Math.max(...xs),
            Math.min(...zs),
            Math.max(...zs),
            Float32Array.from(w.outer.flat()),
          ]);
        }
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute(
          'normal',
          new T.Float32BufferAttribute(
            pos.map((_, i) => (i % 3 == 1 ? 1 : 0)),
            3,
          ),
        );
        let o = mesh(g, waterMat, 0, 0, 0, t.group);
        o.castShadow = o.receiveShadow = false;
        o.userData.shared = false;
        o.frustumCulled = true;
        o.userData.water = true;
        o.renderOrder = 4;
        o.onBeforeRender = mirrorStep;
        let gate = mesh(g, waterGate, 0, 0, 0, t.group);
        gate.castShadow = gate.receiveShadow = false;
        gate.userData.water = true;
        gate.userData.shared = true;
        gate.renderOrder = -2;
        gate.onBeforeRender = mirrorStep;
        t.groundMat.alphaTest = 0.5;
        for (let w of t.water) rim(t, w);
        for (let w of t.water) if (Math.abs(area(w.outer)) > 300) mirrorTile(t, w);
      }
    });
    // Nächstes Ufer: Punkt auf dem Ring, Richtung ins Wasser (nx,nz) und Wasserhöhe; für Stege, Bänke, Schilf
    waterShore = (t, X, Z, maxD = 40) => {
      let best = null;
      for (let w of t.water || []) {
        let p = w.outer;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
          let [a, b] = p[j],
            [c, d] = p[i],
            dx = c - a,
            dz = d - b,
            l = hypot(dx, dz) || 1,
            k = Math.max(0, Math.min(1, ((X - a) * dx + (Z - b) * dz) / (l * l))),
            qx = a + dx * k,
            qz = b + dz * k,
            e = hypot(qx - X, qz - Z);
          if (e < maxD && (!best || e < best.d)) {
            let nx = -dz / l,
              nz = dx / l;
            if (!inside(p, qx + nx * 1.5, qz + nz * 1.5)) {
              nx = -nx;
              nz = -nz;
            }
            best = { x: qx, z: qz, nx, nz, d: e, level: w.level, w, tx: dx / l, tz: dz / l };
          }
        }
      }
      return best;
    };
    waterInside = (w, X, Z, margin = 0) =>
      inside(w.outer, X, Z) && !w.holes.some((q) => inside(q, X, Z)) && edgeDist(w.outer, X, Z) >= margin;
    // Stege und Flosse: begehbare Rechtecke über dem Wasser. waterDeck(t, Mitte x, z, halbe Länge, halbe Breite, Winkel, Höhe)
    waterDeck = (t, x, z, hl, hw, a, y) => {
      (t.decks || (t.decks = [])).push({ x, z, hl, hw, c: cos(a), s: sin(a), y });
    };
    const onDeck = (t, X, Z) =>
      t.decks?.find((d) => {
        let u = X - d.x,
          v = Z - d.z;
        return Math.abs(u * d.c - v * d.s) < d.hl && Math.abs(u * d.s + v * d.c) < d.hw;
      });
    const baseSolid = game.districtSolid,
      baseGround = game.districtGround;
    game.districtSolid = function (X, Z) {
      let t = districts.tiles.get(tileKey(X, Z));
      if (t?.decks && onDeck(t, X, Z)) return false;
      return baseSolid(X, Z);
    };
    game.districtGround = function (X, Z) {
      let t = districts.tiles.get(tileKey(X, Z));
      if (t?.ground && t.decks) {
        let d = onDeck(t, X, Z);
        if (d) return d.y;
      }
      return baseGround(X, Z);
    };
  }
}
