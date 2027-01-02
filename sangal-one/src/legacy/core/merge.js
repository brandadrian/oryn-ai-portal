// SANGAL ONE · Die fertige Altstadt in wenige Netze zusammenfassen: gleiche Wandbilder mit Farbe je Ecke, Schilder auf gemeinsamen Bildtafeln
import * as T from 'three';
import { releaseCanvasAfterUpload } from '../../world/rendering/canvas-memory';
import { isPlaster } from '../../world/building-kit/facade-materials';
import { releaseSigns } from '../city/facades.js';
import { DETAIL } from './quality/levels.js';
import { S, floor, mesh, sky } from './renderer.js';

export function setup() {
  {
    const CELL = 110,
      SIZE = DETAIL.big ? 4096 : 2048,
      lots = new Map(),
      sheets = [],
      gone = [];
    // Platz auf einer Bildtafel, Schilder gleicher Höhe nebeneinander
    let sheet = null;
    function slot(img) {
      let wide = Math.round(img.width * DETAIL.signs),
        high = Math.round(img.height * DETAIL.signs),
        w = wide + 4,
        h = high + 4,
        row = sheet?.rows.find((r) => r.h === h && r.x + w <= SIZE);
      if (!row) {
        if (!sheet || sheet.y + h > SIZE) {
          let c = document.createElement('canvas');
          c.width = c.height = SIZE;
          sheet = { c, g: c.getContext('2d'), y: 0, rows: [] };
          sheets.push(sheet);
          let t = (sheet.t = releaseCanvasAfterUpload(new T.CanvasTexture(c)));
          t.colorSpace = T.SRGBColorSpace;
          t.anisotropy = 4;
          sheet.m = new T.MeshStandardMaterial({ map: t, vertexColors: true, side: T.DoubleSide });
        }
        row = { h, x: 0, y: sheet.y };
        sheet.rows.push(row);
        sheet.y += h;
      }
      let x = row.x + 2,
        y = row.y + 2;
      row.x += w;
      // Rand verdoppeln, damit beim Verkleinern nichts vom Nachbarn hineinläuft
      sheet.g.drawImage(img, x - 2, y - 2, wide + 4, high + 4);
      sheet.g.drawImage(img, x, y, wide, high);
      return {
        m: sheet.m,
        x: x / SIZE,
        y: 1 - (y + high) / SIZE,
        w: wide / SIZE,
        h: high / SIZE,
      };
    }
    const slots = new Map(),
      walls = new Map();
    for (let o of [...S.children]) {
      if (!o.isMesh || o.isInstancedMesh || !o.visible || o === sky || o === floor || o.children.length)
        continue;
      let m = o.material,
        t = m.map,
        g = o.geometry,
        p = g.attributes.position,
        u = g.attributes.uv;
      if (
        Array.isArray(m) ||
        !t ||
        !m.isMeshStandardMaterial ||
        m.transparent ||
        m.alphaTest ||
        m.vertexColors ||
        m.emissiveMap ||
        m.emissive.getHex() ||
        m.normalMap ||
        m.roughnessMap ||
        m.bumpMap ||
        m.metalness ||
        m.roughness !== 1 ||
        m.onBeforeCompile !== T.Material.prototype.onBeforeCompile ||
        !p ||
        !u ||
        !g.attributes.normal ||
        p.count > 30000
      )
        continue;
      let fit = null,
        target;
      if (isPlaster(t)) {
        target = walls.get(t);
        if (!target)
          walls.set(
            t,
            (target = new T.MeshStandardMaterial({ map: t, vertexColors: true, side: T.DoubleSide })),
          );
      } else if (t.isCanvasTexture && t.image.width <= 512 && t.image.height <= 128) {
        let ok = true;
        for (let i = 0; i < u.array.length && ok; i++) ok = u.array[i] >= -0.001 && u.array[i] <= 1.001;
        if (!ok) continue;
        fit = slots.get(t);
        if (!fit) slots.set(t, (fit = slot(t.image)));
        target = fit.m;
      } else continue;
      o.updateMatrix();
      let n = p.count,
        idx = g.index,
        N = idx ? idx.count : n,
        A = new T.Vector3(),
        B = new T.Vector3(),
        nm = new T.Matrix3().getNormalMatrix(o.matrix),
        c = m.color;
      for (let i = 0; i < N; i += 3) {
        let lot;
        for (let k = 0; k < 3; k++) {
          let j = idx ? idx.getX(i + k) : i + k;
          A.fromBufferAttribute(p, j).applyMatrix4(o.matrix);
          B.fromBufferAttribute(g.attributes.normal, j).applyMatrix3(nm).normalize();
          if (!k) {
            let key = target.uuid + Math.floor(A.x / CELL) + ',' + Math.floor(A.z / CELL) + o.castShadow;
            lot = lots.get(key);
            if (!lot) lots.set(key, (lot = { m: target, shadow: o.castShadow, p: [], n: [], u: [], c: [] }));
          }
          lot.p.push(A.x, A.y, A.z);
          lot.n.push(B.x, B.y, B.z);
          lot.c.push(c.r, c.g, c.b);
          let U = u.getX(j),
            W = u.getY(j);
          lot.u.push(...(fit ? [fit.x + U * fit.w, fit.y + W * fit.h] : [U, W]));
        }
      }
      gone.push(o);
    }
    for (let o of gone) {
      S.remove(o);
      o.geometry.dispose();
    }
    // Die einzelnen Schilder sind jetzt auf den Tafeln. Ihre Leinwände brauchten auf dem Handy über 100 MB
    const inUse = new Set();
    S.traverse((o) => [o.material].flat().forEach((m) => m?.map && inUse.add(m.map)));
    releaseSigns((t) => inUse.has(t));
    for (let l of lots.values()) {
      let g = new T.BufferGeometry();
      for (let [n, a, k] of [
        ['position', l.p, 3],
        ['normal', l.n, 3],
        ['uv', l.u, 2],
        ['color', l.c, 3],
      ])
        g.setAttribute(n, new T.Float32BufferAttribute(a, k));
      let o = mesh(g, l.m);
      o.castShadow = l.shadow;
    }
  }
}
