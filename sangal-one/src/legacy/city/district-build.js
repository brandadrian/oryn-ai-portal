// SANGAL ONE · Quartiere zeichnen: Boden mit gemalten Strassen, Häuser fern mit Fenstertextur und nah mit dem Fassaden-Baukasten, Bäume, Horizont
import { loadPicture } from '../../world/rendering/picture-loader';
import { releaseCanvasAfterUpload } from '../../world/rendering/canvas-memory';
import * as T from 'three';
import { game } from '../core/state.js';
import { VIEW, districts, tileHeight } from './districts.js';
import { cutHoles, roadsOnGround } from './decks.js';
import {
  C,
  PI,
  R,
  S,
  atan2,
  cos,
  floor,
  grain,
  hypot,
  loader,
  mat,
  mesh,
  quad,
  rand,
  roof,
  sin,
  sky,
  tex,
} from '../core/renderer.js';
import { KIT, dice, facade, houseStyle, plasterTex, put, signMat } from './facades.js';
import { measured, dataFolder } from '../core/loaded-data.js';
import { SIGNS, churchPart } from './measured.js';
import { crownGeo, leafMat } from './trees.js';
import { DETAIL } from '../core/quality/levels.js';

export let grit,
  windowTex,
  farWall,
  nearWall,
  roofTiles,
  roofFlat,
  shingleTex,
  shingleWall,
  ROOFS,
  FLAT,
  GREEN_COPPER,
  boxMat,
  farCrown,
  farLeaf,
  nearCrown,
  stemGeo,
  stemMat,
  detailTurn,
  horizonFrom;
export const GROUND_COLORS = {
  paved: '#8b8880',
  gravel: '#8d857a',
  grass: '#7d9a4c',
  garden: '#86a054',
  sand: '#c6b48a',
  wood: '#5f7a3c',
  track: '#a85a44',
  pitch: '#6f9c45',
  water: '#5f8fa6',
};
export const ROAD_STYLE = {
  motorway: [11, '#5d5c5a'],
  trunk: [9, '#62605d'],
  primary: [8.4, '#64625f'],
  secondary: [7.6, '#666461'],
  tertiary: [6.6, '#686663'],
  residential: [5.4, '#6c6a67'],
  unclassified: [5, '#6c6a67'],
  living_street: [4.8, '#77736c'],
  service: [3.4, '#76736e'],
  pedestrian: [5, '#9b948a'],
  footway: [1.9, '#a39c90'],
  path: [1.3, '#a8977a'],
  track: [2.6, '#a08f74'],
  cycleway: [2.2, '#8f7f78'],
  steps: [2, '#b3aca0'],
};
export const SIDEWALK = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified']);
export const paintHooks = [];
export function paintGround(t, size) {
  let c = document.createElement('canvas');
  c.width = c.height = size;
  let g = c.getContext('2d'),
    k = size / districts.tile,
    line = (p, w, col) => {
      g.lineWidth = w;
      g.strokeStyle = col;
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] / 100, p[i + 1] / 100);
      g.stroke();
    };
  g.fillStyle = '#98a465';
  g.fillRect(0, 0, size, size);
  g.setTransform(k, 0, 0, k, size / 2, size / 2);
  g.lineJoin = g.lineCap = 'round';
  for (let [kind, rings] of t.areas) {
    g.fillStyle = GROUND_COLORS[kind];
    g.beginPath();
    for (let r of rings) {
      for (let i = 0; i < r.length; i += 2) g.lineTo(r[i] / 100, r[i + 1] / 100);
      g.closePath();
    }
    g.fill('evenodd');
    if (kind == 'pitch') {
      g.strokeStyle = '#ffffffaa';
      g.lineWidth = 0.25;
      g.stroke();
    }
  }
  for (let f of paintHooks) f(t, g, 0);
  // Hof und Vorplatz rund ums Haus
  g.strokeStyle = '#a19b8e';
  g.lineWidth = 3.2;
  for (let h of t.houses)
    for (let r of h.f) {
      g.beginPath();
      for (let i = 0; i < r.length; i += 2) g.lineTo(r[i] / 100, r[i + 1] / 100);
      g.closePath();
      g.stroke();
    }
  for (let [w, p] of t.streams) line(p, w, '#6694a8');
  let order = Object.keys(ROAD_STYLE),
    base = (r) => r[1].replace('_link', ''),
    roads = roadsOnGround(t, t.roads, 2).sort((a, b) => order.indexOf(base(b)) - order.indexOf(base(a)));
  for (let r of roads) if (SIDEWALK.has(base(r))) line(r[4], ROAD_STYLE[base(r)][0] + 3.6, '#a7a196');
  for (let r of roads) if (SIDEWALK.has(base(r))) line(r[4], ROAD_STYLE[base(r)][0] + 0.35, '#c9c4ba');
  for (let r of roads) line(r[4], ...(ROAD_STYLE[base(r)] || [3, '#76736e']));
  g.setLineDash([3, 4]);
  g.lineCap = 'butt';
  for (let r of roads)
    if (['trunk', 'primary', 'secondary', 'tertiary'].includes(base(r)) && !r[3]) line(r[4], 0.16, '#e9e6dc');
  g.setLineDash([]);
  for (let [, p] of roadsOnGround(t, t.rails, 0)) {
    line(p, 3.4, '#857b6f');
    g.setLineDash([0.28, 0.45]);
    line(p, 2.4, '#5e5348');
    g.setLineDash([]);
    line(p, 1.55, '#b9b4ac');
    line(p, 1.33, '#7b7166');
  }
  for (let f of paintHooks) f(t, g, 1);
  let m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 8;
  return releaseCanvasAfterUpload(m);
}
export function withGrit(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: grit };
    s.vertexShader =
      'varying vec2 vGrit;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrit=position.xz;');
    s.fragmentShader =
      'uniform sampler2D grit;varying vec2 vGrit;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb*=.55+.45*texture2D(grit,vGrit*.37).g+.45*texture2D(grit,vGrit*.061).g;',
      );
  };
  return m;
}
export function groundMesh(t) {
  let { step, n } = districts,
    p = new Float32Array(n * n * 3),
    u = new Float32Array(n * n * 2),
    ix = [],
    s = districts.tile,
    deep = (X, Z) => X > -345 && X < 225 && Z > -415 && Z < 250;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let k = j * n + i,
        X = t.x0 + i * step,
        Z = t.z0 + j * step;
      // Unter den Rand der Altstadt etwas tiefer legen, damit keine Lücke bleibt
      p.set([X, t.ground[k] / 100 - (deep(X, Z) ? 0.35 : 0), Z], k * 3);
      u.set([i / (n - 1), 1 - j / (n - 1)], k * 2);
      if (i < n - 1 && j < n - 1 && !(X >= -340 && X + step <= 220 && Z >= -410 && Z + step <= 245))
        ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('uv', new T.BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  t.coarse = paintGround(t, 256);
  t.groundMat = cutHoles(withGrit(new T.MeshStandardMaterial({ map: t.coarse, roughness: 0.95 })), t);
  let o = mesh(g, t.groundMat, 0, 0, 0, t.group);
  o.castShadow = false;
  return o;
}
export const WALLS = {
  town: [
    '#e6dcc4',
    '#ece4d3',
    '#d9c8a8',
    '#d6b39a',
    '#e2cb9c',
    '#c4ccc0',
    '#dcc6b4',
    '#ece8dc',
    '#c8cfd0',
    '#cbb89c',
  ],
  villa: ['#f0ead9', '#e9dfc6', '#e8d9b5', '#dcd8cc', '#f2efe6', '#dfc9a8', '#d5ddd8', '#e7cdb9'],
  block: ['#e3dfd6', '#d4d0c8', '#dcd3c0', '#c9ccca', '#e6e1d2', '#cfc4b2'],
  modern: ['#eceae4', '#d9d9d5', '#c4c2bc', '#e5dfd2', '#b9b4aa'],
  hall: ['#c3c8ca', '#aeb6ba', '#d2d0c8', '#9fa9ac', '#bcb7ab'],
  farm: ['#8f6a48', '#7c5a3e', '#a07a55', '#e8e0cc'],
  church: ['#e2d6bd', '#d8ccb2'],
  small: ['#cfc8ba', '#a98d6c', '#b9b3a6', '#8f7a60'],
};
export const PAINTED = new Set(['town', 'villa', 'block', 'modern', 'hall']);
export const colored = (map) =>
  new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.9 });
export function houseMeshes(t) {
  let sets = { tile: [[], [], []], flat: [[], [], []], plain: [[], [], []], shingle: [[], [], []] },
    q = [0, 1, 2, 3].map(() => [[], [], []]),
    at = 0,
    s = t.shapes,
    wallAt = 0;
  for (let h of t.houses) wallAt += h.r;
  for (let h of t.houses) {
    let r = dice(h.id),
      col = new T.Color(WALLS[h.s][Math.floor(r() * WALLS[h.s].length)]),
      tile = ROOFS[Math.floor(r() * ROOFS.length)],
      flat = FLAT[Math.floor(r() * FLAT.length)],
      X = 0,
      Z = 0,
      low = 1e9;
    let own = QUARTER_HOUSES[h.id];
    if (own?.wall) col = new T.Color(own.wall);
    if (own?.roof) tile = flat = new T.Color(own.roof);
    h.color = col;
    for (let i = wallAt * 9; i < (wallAt + h.w) * 9; i += 3) {
      X += s[i];
      Z += s[i + 2];
      low = Math.min(low, s[i + 1] / 50);
    }
    X = t.cx + X / 50 / (h.w * 3 || 1);
    Z = t.cz + Z / 50 / (h.w * 3 || 1);
    h.x = X;
    h.z = Z;
    h.q = (X > t.cx ? 1 : 0) + (Z > t.cz ? 2 : 0);
    if (own?.hide) {
      at += h.r;
      wallAt += h.w;
      continue;
    }
    let put = (set, c, i, uv) => {
      let p = [];
      for (let k = 0; k < 9; k += 3)
        p.push(t.cx + s[i + k] / 50, s[i + k + 1] / 50, t.cz + s[i + k + 2] / 50);
      let e = [p[3] - p[0], p[4] - p[1], p[5] - p[2]],
        f = [p[6] - p[0], p[7] - p[1], p[8] - p[2]],
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        l = hypot(...n);
      if (l < 1e-4) return;
      set = typeof set == 'function' ? set(n.map((v) => v / l)) : set;
      c = typeof c == 'function' ? c(n.map((v) => v / l)) : c;
      set[0].push(...p);
      for (let k = 0; k < 9; k += 3) {
        set[1].push(c.r, c.g, c.b);
        set[2].push(
          ...uv(
            p[k],
            p[k + 1],
            p[k + 2],
            n.map((v) => v / l),
          ),
        );
      }
    };
    for (let i = at; i < at + h.r; i++)
      put(
        (n) => (Math.abs(n[1]) > 0.98 || (h.s == 'church' && Math.abs(n[1]) < 0.5) ? sets.flat : sets.tile),
        (n) => (Math.abs(n[1]) > 0.98 ? flat : h.s == 'church' && Math.abs(n[1]) < 0.5 ? GREEN_COPPER : tile),
        i * 9,
        (a, b, c, n) => {
          let m = hypot(n[0], n[2]),
            ux = m > 0.02 ? -n[2] / m : 1,
            uz = m > 0.02 ? n[0] / m : 0;
          return [(a * ux + c * uz) / 2.4, m < 0.2 ? (a * uz - c * ux) / 2.4 : b / Math.max(m, 0.3) / 2.4];
        },
      );
    let set = own?.shingle ? sets.shingle : PAINTED.has(h.s) ? q[h.q] : sets.plain,
      k = own?.shingle ? 1.6 : 3.1;
    for (let i = wallAt; i < wallAt + h.w; i++)
      put(set, col, i * 9, (a, b, c, n) => {
        let l = hypot(n[0], n[2]) || 1;
        return [(a * n[2] - c * n[0]) / l / k, (b - low - 0.3) / k];
      });
    at += h.r;
    wallAt += h.w;
  }
  let geo = ([p, c, u]) => {
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.computeVertexNormals();
    return g;
  };
  for (let [k, m] of [
    ['tile', roofTiles],
    ['flat', roofFlat],
    ['plain', nearWall],
    ['shingle', shingleWall],
  ])
    if (sets[k][0].length) mesh(geo(sets[k]), m, 0, 0, 0, t.group);
  t.quarters = q.map((w, i) => ({
    walls: w[0].length ? mesh(geo(w), farWall, 0, 0, 0, t.group) : null,
    cx: t.cx + (i & 1 ? 50 : -50),
    cz: t.cz + (i & 2 ? 50 : -50),
    kit: null,
  }));
}
export const QUARTER_HOUSES = {};
// Nahe Häuser mit dem Baukasten der Altstadt: Fenster, Läden, Türen, Gesimse
export function districtStyle(h) {
  let st = houseStyle(h.id, h.s == 'block' || h.s == 'modern' || h.s == 'hall' || h.s == 'farm'),
    r = dice(+h.id + 31);
  // Nur Läden mit Schaufenster; Parkplätze, Schulen und Ähnliches bekommen eine gewöhnliche Front
  if (h.shops && h.s != 'hall') {
    let k = measured.names.kinds;
    h.shops = h.shops.filter((n) => k[n] >= 0);
    if (!h.shops.length) h.shops = null;
  }
  st.shop = !!h.shops;
  st.shops = h.shops;
  if (h.shops) st.signColor = SIGNS[Math.floor(r() * SIGNS.length)];
  if (h.s == 'villa') {
    if (st.kind == 'city') st.kind = 'town';
    st.axis = 2.5 + r();
  }
  if (h.s == 'block') {
    st.axis = 2.9 + r() * 0.8;
    st.w = 1.35;
    st.h = 1.55;
  }
  if (h.s == 'modern') {
    st.axis = 3.1 + r() * 0.9;
    st.w = 1.9;
    st.h = 1.75;
  }
  if (h.s == 'farm') {
    st.axis = 3.4;
    st.w = 0.9;
    st.h = 1.05;
  }
  return Object.assign(st, QUARTER_HOUSES[h.id]);
}
// Bauteile (put, quad, tri, box), die fn zeichnet, in einer eigenen Gruppe sammeln statt in der Altstadt
export function collect(name, fn) {
  let keep = [game.bins, game.groups, game.batches],
    group = new T.Group();
  group.matrixAutoUpdate = false;
  game.bins = new Map();
  game.groups = new Map();
  game.batches = new Map();
  game.kitCell = name;
  try {
    fn(group);
    for (let [k, list] of game.bins) {
      let kind = k.split('|')[0],
        [geo, m] = KIT[kind],
        o = new T.InstancedMesh(geo, m, list.length / 2),
        c = new T.Color();
      for (let n = 0; n < list.length; n += 2) {
        o.setMatrixAt(n / 2, list[n]);
        o.setColorAt(n / 2, c.set(list[n + 1]));
      }
      o.computeBoundingSphere();
      o.matrixAutoUpdate = false;
      o.receiveShadow = true;
      o.castShadow = kind == 'part';
      group.add(o);
    }
    for (let [geo, list] of game.batches) {
      let o = new T.InstancedMesh(geo, boxMat, list.length),
        c = new T.Color();
      list.forEach(([m, color], n) => {
        m.elements[13] += game.ground(m.elements[12], m.elements[14]);
        o.setMatrixAt(n, m);
        o.setColorAt(n, c.set(color));
      });
      o.computeBoundingSphere();
      o.castShadow = o.receiveShadow = true;
      group.add(o);
    }
    for (let [m, [v, u]] of game.groups) {
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
      g.computeVertexNormals();
      mesh(g, m, 0, 0, 0, group);
    }
  } finally {
    [game.bins, game.groups, game.batches] = keep;
    game.kitCell = '';
  }
  return group;
}
export function buildKit(t, i) {
  let q = t.quarters[i];
  q.kit = collect(t.key + '/' + i, () => {
    for (let h of t.houses)
      if (h.q == i && h.p.length && h.s != 'small' && !QUARTER_HOUSES[h.id]?.hide) {
        let st = districtStyle(h),
          longest = null,
          best = 0;
        for (let w of h.p) {
          let l = hypot(w[0] - w[2], w[1] - w[3]);
          if (w[7] & 1 && l > best) {
            best = l;
            longest = w;
          }
        }
        for (let w of h.p) {
          let [X, Z, U, V, base, eave, ridge, f] = w.map((v, k) =>
            k < 4 ? v / 100 + (k % 2 ? t.cz : t.cx) : k < 7 ? v / 100 : v,
          );
          if (h.s == 'church') churchPart(X, Z, U, V, base, eave, f & 2);
          else if (h.s == 'hall') hallFacade(h, X, Z, U, V, base, eave, f);
          else
            facade(
              X,
              Z,
              U,
              V,
              eave,
              1,
              st,
              { base, ridge, street: !!(f & 1), raised: !!(f & 2), bare: true, main: w === longest },
              '',
              true,
            );
        }
      }
  });
  t.group.add(q.kit);
  if (q.walls) q.walls.material = nearWall;
}
// Hallen, Läden und grosse Zweckbauten: Fensterbänder, Tore und ein Dachrand statt einzelner Fenster
export function hallFacade(h, X, Z, U, V, base, eave, f) {
  let l = hypot(U - X, V - Z),
    rot = atan2(Z - V, U - X),
    H = eave - base,
    r = dice(+h.id + 3),
    at = (m, y, d) => [
      (X + U) / 2 + m * cos(rot) + d * sin(rot),
      base + y,
      (Z + V) / 2 - m * sin(rot) + d * cos(rot),
    ],
    add = (k, m, y, d, w, hh, t, c) => put(k, ...at(m, y, d), rot, w, hh, t, c);
  if (l < 2.5 || H < 2.6) return;
  let dark = new T.Color(h.color).multiplyScalar(0.55).getHex(),
    office = r() < 0.45,
    floors = Math.max(1, Math.floor((H - 0.6) / 3.5)),
    fh = (H - 0.5) / floors,
    n = Math.max(1, Math.round(l / (office ? 2.1 : 5.4))),
    s = l / n;
  add('part', 0, H - 0.22, 0.14, l + 0.1, 0.44, 0.28, dark);
  add('part', 0, 0.22, 0.05, l, 0.44, 0.12, 0x86847e);
  for (let i = 0; i < floors; i++) {
    let y = i * fh + fh * 0.56,
      wh = Math.min(fh * 0.5, office ? 1.75 : 1.25);
    if (i == 0 && !(f & 2) && (h.shops || f & 1) && l > 6) {
      let gh = Math.min(fh - 0.5, 3.1);
      for (let j = 0; j < n; j++) {
        let m = (j + 0.5) * s - l / 2;
        if (h.shops || office) {
          add('pane', m, gh / 2 + 0.3, 0.06, s * 0.93, gh, 1, 0xdfe8ea);
          add('part', m - s / 2, gh / 2 + 0.3, 0.09, 0.1, gh, 0.1, 0x3a3f42);
        } else if (j % 2 == 0) {
          add('part', m, 1.9, 0.06, Math.min(4, s * 0.75), 3.2, 0.1, 0x7f878b);
          for (let q = 1; q < 5; q++)
            add('trim', m, q * 0.64 + 0.2, 0.08, Math.min(4, s * 0.75), 0.04, 0.05, 0x62696d);
        } else add('pane', m, y, 0.05, s * 0.6, wh, 1, 0xd5dee2);
      }
      continue;
    }
    for (let j = 0; j < n; j++) {
      let m = (j + 0.5) * s - l / 2;
      add('pane', m, y, 0.05, office ? s * 0.9 : s * 0.94, wh, 1, 0xd5dee2);
      add('trim', m - s / 2 + 0.02, y, 0.08, 0.09, wh, 0.08, 0x4a5054);
    }
    add('part', 0, y - wh / 2 - 0.06, 0.1, l, 0.1, 0.16, 0xb9bcbb);
  }
  if (h.shops && f & 1 && l > 8) {
    let m = signMat(h.shops[0], '#2f3638', '#ffffff'),
      W = Math.min(9, l * 0.5),
      y = Math.min(H - 0.9, fh + 0.1);
    quad(
      m,
      at(-W / 2, y - 0.45, 0.2),
      at(W / 2, y - 0.45, 0.2),
      at(W / 2, y + 0.45, 0.2),
      at(-W / 2, y + 0.45, 0.2),
      1,
      1,
    );
  }
}
export function dropKit(q) {
  if (!q.kit) return;
  q.kit.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    else if (o.isMesh) o.geometry.dispose();
  });
  q.kit.removeFromParent();
  q.kit = null;
  if (q.walls) q.walls.material = farWall;
}
export function plantTile(t) {
  if (!t.trees.length) return;
  let n = t.trees.length,
    O = new T.Object3D(),
    c = new T.Color(),
    r = dice(t.i * 977 + t.j * 31 + 5000),
    far = new T.InstancedMesh(farCrown, farLeaf, n),
    near = new T.InstancedMesh(nearCrown, leafMat, n),
    stem = new T.InstancedMesh(stemGeo, stemMat, n);
  t.trees.forEach(([a, b, H, w], i) => {
    let X = t.cx + a / 100,
      Z = t.cz + b / 100,
      h = H / 100,
      y = tileHeight(t, X, Z),
      free = Math.min(3.4, h * 0.3),
      ry = (h - free) / 2;
    w = w / 100;
    O.position.set(X, y + free + ry * 0.94, Z);
    O.rotation.set(0, r() * 7, 0);
    O.scale.set(w * 1.02, ry, w * 1.02);
    O.updateMatrix();
    near.setMatrixAt(i, O.matrix);
    O.scale.set(w * 0.9, ry * 0.92, w * 0.9);
    O.updateMatrix();
    far.setMatrixAt(i, O.matrix);
    c.setHSL(0.24 + r() * 0.05, 0.5 + r() * 0.16, 0.4 + r() * 0.12);
    near.setColorAt(i, c);
    c.setHSL(0.24 + r() * 0.05, 0.42, 0.24 + r() * 0.07);
    far.setColorAt(i, c);
    let d = 0.16 + h * 0.017;
    O.position.set(X, y + (free + ry * 0.7) / 2 - 0.2, Z);
    O.scale.set(d, free + ry * 0.7 + 0.4, d);
    O.updateMatrix();
    stem.setMatrixAt(i, O.matrix);
  });
  for (let o of [far, near, stem]) {
    o.computeBoundingSphere();
    o.castShadow = o !== far;
    o.receiveShadow = o === stem;
    t.group.add(o);
  }
  t.leaves = { far, near, stem };
  near.visible = stem.visible = false;
}
export const tileHooks = [];
export function buildTile(t) {
  t.group = new T.Group();
  t.group.matrixAutoUpdate = false;
  S.add(t.group);
  for (let f of tileHooks) f(t, 0);
  t.floor = groundMesh(t);
  houseMeshes(t);
  plantTile(t);
  for (let f of landmarksOf.get(t.key) || []) t.group.add(collect(t.key + '/hand', (g) => f(t, g)));
  for (let f of tileHooks) f(t, 1);
}
export const landmarksOf = new Map();
export function landmark(key, fn) {
  if (!landmarksOf.has(key)) landmarksOf.set(key, []);
  landmarksOf.get(key).push(fn);
}
export function detailTile(t, d) {
  let now = performance.now(),
    free = now > detailTurn;
  if (d < 30 && !t.fine && free) {
    t.fine = paintGround(t, DETAIL.ground);
    t.groundMat.map = t.fine;
    detailTurn = now + 60;
    free = false;
  } else if (d > 90 && t.fine) {
    t.groundMat.map = t.coarse;
    t.fine.dispose();
    t.fine = null;
  }
  if (t.leaves) {
    let near = d < VIEW.tree;
    t.leaves.near.visible = t.leaves.stem.visible = near;
    t.leaves.far.visible = !near;
  }
  t.quarters.forEach((q, i) => {
    let l = hypot(Math.max(0, Math.abs(game.x - q.cx) - 50), Math.max(0, Math.abs(game.z - q.cz) - 50));
    if (l < VIEW.fine && !q.kit && free && t.houses.some((h) => h.q == i)) {
      buildKit(t, i);
      detailTurn = now + 60;
      free = false;
      R.shadowMap.needsUpdate = true;
    } else if (l > VIEW.rough) dropKit(q);
  });
}
export function dropTile(t) {
  t.quarters.forEach(dropKit);
  t.group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    else if (o.isMesh && !o.userData.shared) o.geometry.dispose();
  });
  t.coarse.dispose();
  t.fine?.dispose();
  t.groundMat.dispose();
  t.group.removeFromParent();
}
export function setup() {
  grit = tex(256, 256, (g, f) => {
    f(0, 0, 256, 256, '#808080');
    for (let i = 0; i < 900; i++) {
      let c = (100 + rand() * 56) | 0;
      f(rand() * 256, rand() * 256, 1 + rand() * 3, 1 + rand() * 3, `rgb(${c},${c},${c})`);
    }
    grain(g, 54);
  });
  grit.colorSpace = T.NoColorSpace;
  windowTex = tex(256, 256, (g, f) => {
    f(0, 0, 256, 256, '#fff');
    grain(g, 10);
    f(80, 66, 96, 128, '#c8c2b4');
    f(88, 74, 80, 112, '#3c4a55');
    f(88, 74, 80, 34, '#7d909c');
    f(125, 74, 6, 112, '#eee9dc');
    f(88, 108, 80, 5, '#eee9dc');
    f(74, 194, 108, 8, '#d8d2c4');
  });
  farWall = colored(windowTex);
  nearWall = colored(plasterTex(16));
  roofTiles = colored(roof.map);
  roofFlat = colored(plasterTex(28));
  shingleTex = tex(128, 128, (g, f) => {
    f(0, 0, 128, 128, '#b4b4b4');
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 9; x++) {
        let v = (178 + rand() * 62) | 0,
          X = x * 16 + (y % 2) * 8,
          Y = y * 16;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(X, Y, 15, 11);
        g.beginPath();
        g.arc(X + 7.5, Y + 11, 7.5, 0, PI);
        g.fill();
        f(X, Y + 13, 15, 3, '#0003');
      }
    grain(g, 16);
  });
  shingleWall = colored(shingleTex);
  ROOFS = ['#df9c7a', '#c98a6a', '#b77c62', '#d2a184', '#a8705a', '#8b7a70'].map((c) => new T.Color(c));
  FLAT = ['#8f8d86', '#a3a097', '#7f7f7c', '#8c9382'].map((c) => new T.Color(c));
  GREEN_COPPER = new T.Color('#6f9a8b');
  boxMat = mat(null);
  farCrown = new T.IcosahedronGeometry(1, 1);
  farLeaf = new T.MeshLambertMaterial({ color: 0xffffff });
  nearCrown = crownGeo(dice(78));
  stemGeo = new T.CylinderGeometry(0.5, 0.8, 1, 5);
  stemMat = new T.MeshLambertMaterial({ color: 0x6b5a48 });
  detailTurn = 0;
  horizonFrom = { value: VIEW.load - 60 };
  {
    let [step, nx, nz] = districts.farGrid,
      [x0, , z0] = districts.area,
      p = new Float32Array(nx * nz * 3),
      u = new Float32Array(nx * nz * 2),
      ix = [];
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        let k = j * nx + i;
        p.set([x0 + i * step, districts.far[k] / 10 - 3, z0 + j * step], k * 3);
        u.set([i / (nx - 1), 1 - j / (nz - 1)], k * 2);
        if (i < nx - 1 && j < nz - 1) ix.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
      }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('uv', new T.BufferAttribute(u, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    let map = loadPicture(dataFolder + 'tiles/map_all.webp', { maxWidth: DETAIL.picture });
    let m = new T.MeshLambertMaterial({ map, color: 0xffffff });
    m.onBeforeCompile = (s) => {
      s.uniforms.horizonFrom = horizonFrom;
      s.vertexShader =
        'varying vec2 vFar;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFar=position.xz;');
      s.fragmentShader =
        'uniform float horizonFrom;varying vec2 vFar;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          'if(distance(vFar,cameraPosition.xz)<horizonFrom||vFar.x>-345.&&vFar.x<225.&&vFar.y>-415.&&vFar.y<254.)discard;\n#include <map_fragment>\ndiffuseColor.rgb=diffuseColor.rgb*1.5+.06;',
        );
    };
    let o = mesh(g, m);
    o.castShadow = o.receiveShadow = false;
    floor.visible = false;
    S.fog.density = 0.0021;
    C.far = 2600;
    C.updateProjectionMatrix();
    sky.scale.setScalar(2.6);
  }
}
