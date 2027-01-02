// SANGAL ONE · Fassaden-Baukasten: gebaute Häuser aus Putz, Fenstern, Läden, Erkern, Balkonen und Ladenfronten (keine Fotos)
import { releaseCanvas } from '../../world/rendering/canvas-memory';
import * as T from 'three';
import { game } from '../core/state.js';
import { C, PI, S, atan2, cos, grain, hypot, mat, quad, rand, sin, tex } from '../core/renderer.js';
import { DETAIL } from '../core/quality/levels.js';
import { measured } from '../core/loaded-data.js';

export let plaster,
  stoneWall,
  churchWall,
  whiteWall,
  paneMat,
  curtainMat,
  shopGlasses,
  shopGlass,
  ringShape,
  painted,
  flatColor,
  KIT,
  kitO;
export const PLASTER = [
  '#e9dcc0',
  '#f1e9d8',
  '#dcc9a6',
  '#d8a98b',
  '#e6c58d',
  '#bccabd',
  '#e3c3ae',
  '#f3efe4',
  '#c9d3d6',
  '#cfb795',
  '#e9d3a8',
  '#b9b3a5',
  '#dfb7a0',
  '#a9bcc4',
];
export const SHUTTERS = [0x3f5b49, 0x2f4a3f, 0x6f2f2a, 0x6d6a5c, 0x4c6070, 0x7a5a3c];
export const STONE = [0xcfc2a6, 0xbfb296, 0xd9d0bb, 0xb8ab92];
export const SHOP_SIGNS = {
  '311107303:2': ['Bäckerei Kuhn', '#7d1f26', '#fff3dc'],
  '404569227:1': ['Confiserie Roggwiller', '#2c2a27', '#e7cf9a'],
  '311107328:7': ['Orell Füssli', '#8e1d24', '#ffffff'],
  '311107322:1': ['ONLY', '#1c1c1e', '#ffffff'],
  '311107322:3': ['ONLY', '#1c1c1e', '#ffffff'],
  '310025499:2': ['Läderach', '#3b2417', '#ecd9b0'],
  '396666851:2': ['Praliné Scherrer', '#5b2b3a', '#f4dfc7'],
  '311107310:3': ['Starbucks', '#0f4a38', '#ffffff'],
  '311107333:2': ['H&M', '#f3eee6', '#b3202c'],
  '404569192:1': ['Sprüngli', '#20344f', '#f3e6c4'],
  '404569179:1': ['Bucherer', '#12382f', '#e6d3a0'],
  '404569178:2': ['Dosenbach', '#c8102e', '#ffffff'],
  '311107327:1': ['Blue Tomato', '#16222e', '#58b6e8'],
  '404569224:1': ['Rituals', '#e9e1d2', '#3a332c'],
  '310025500:1': ['Coop City', '#e8590c', '#ffffff'],
  '404569239:2': ['Rösslitor Bücher', '#26323d', '#f1e6cf'],
  '729386769:3': ['Falken Drogerie', '#20503a', '#f6ecd2'],
};
export const TRADES = [
  ['Apotheke', '#1f7a45'],
  ['Mode', '#54402f'],
  ['Sport', '#c99a2b'],
  ['Papeterie', '#31506b'],
  ['Optik', '#2b3b46'],
  ['Blumen', '#4b6b3a'],
  ['Uhren', '#33302c'],
  ['Café', '#6b3d2a'],
  ['Schuhe', '#73323a'],
  ['Textil', '#8a6a4a'],
  ['Bücher', '#2f4858'],
  ['Spielwaren', '#a33b2b'],
  ['Käse', '#8b6b1f'],
  ['Coiffeur', '#3f3a4f'],
  ['Haushalt', '#4a5a5a'],
  ['Stickerei', '#7c5a6b'],
];
export const plasterTexes = {};
export function plasterTex(k, stone) {
  let l = (plasterTexes[k + '|' + !!stone] ||= []);
  l.n = (l.n || 0) + 1;
  let t = (l[l.n % 2] ||= newPlaster(k, stone));
  t.plaster = true;
  return t;
}
export function newPlaster(k, stone) {
  return tex(256, 256, (g, f) => {
    f(0, 0, 256, 256, '#f4f4f4');
    for (let i = 0; i < 70; i++) {
      let X = rand() * 256,
        Y = rand() * 256,
        r = 18 + rand() * 50,
        l = g.createRadialGradient(X, Y, 0, X, Y, r);
      l.addColorStop(0, rand() < 0.5 ? '#ffffff30' : '#9a938818');
      l.addColorStop(1, '#ffffff00');
      f(X - r, Y - r, 2 * r, 2 * r, l);
    }
    if (stone)
      for (let y = 0; y < 4; y++) {
        f(0, y * 64, 256, 2, '#8d867a66');
        for (let i = 0; i < 3; i++) f((i * 86 + (y % 2) * 43) % 256, y * 64, 2, 64, '#8d867a55');
      }
    grain(g, k);
  });
}
export const placed = (...a) => {
  let m = mat(...a);
  m.userData.placed = true;
  return m;
};
export const glassTex = (curtain) =>
  tex(64, 128, (g, f) => {
    let l = g.createLinearGradient(0, 0, 26, 128);
    l.addColorStop(0, '#8fa6b5');
    l.addColorStop(0.34, '#4d5f6c');
    l.addColorStop(0.36, '#33424d');
    l.addColorStop(1, '#1d262d');
    f(0, 0, 64, 128, l);
    if (curtain) {
      f(0, 0, 15, 128, '#d9d4c7aa');
      f(49, 0, 15, 128, '#d9d4c7aa');
      f(0, 0, 64, 17, '#d9d4c788');
    }
  });
// Bauteile mit sichtbaren Seiten, Farbe je Teil: [x,y,z,w,h,d,Farbe,nur vorne]
export function partGeo(parts) {
  let pos = [],
    nor = [],
    col = [],
    uv = [];
  for (let [X, Y, Z, w, h, d, c, flat] of parts) {
    let C = new T.Color(c),
      [l, r, b, t, f] = [X - w / 2, X + w / 2, Y - h / 2, Y + h / 2, Z + d];
    let q = (n, ...p) => {
      for (let i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...p[i]);
        nor.push(...n);
        col.push(C.r, C.g, C.b);
        uv.push(+(i == 1 || i == 2), +(i > 1));
      }
    };
    q([0, 0, 1], [l, b, f], [r, b, f], [r, t, f], [l, t, f]);
    if (flat) continue;
    q([-1, 0, 0], [l, b, Z], [l, b, f], [l, t, f], [l, t, Z]);
    q([1, 0, 0], [r, b, f], [r, b, Z], [r, t, Z], [r, t, f]);
    q([0, 1, 0], [l, t, f], [r, t, f], [r, t, Z], [l, t, Z]);
    q([0, -1, 0], [l, b, Z], [r, b, Z], [r, b, f], [l, b, f]);
  }
  let g = new T.BufferGeometry();
  for (let [n, a, k] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['color', col, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(n, new T.Float32BufferAttribute(a, k));
  return g;
}
// Erkerdach: Profil aus [Breite, Höhe], hinten an der Wand
export function roofGeo(P) {
  let p = [];
  for (let i = 1; i < P.length; i++) {
    let [a, y] = P[i - 1],
      [b, Y] = P[i],
      q = (A, B, C, D) => p.push(...A, ...B, ...C, ...A, ...C, ...D);
    q([-a / 2, y, a], [a / 2, y, a], [b / 2, Y, b], [-b / 2, Y, b]);
    q([a / 2, y, a], [a / 2, y, 0], [b / 2, Y, 0], [b / 2, Y, b]);
    q([-a / 2, y, 0], [-a / 2, y, a], [-b / 2, Y, b], [-b / 2, Y, 0]);
  }
  let w = P[0][0];
  p.push(-w / 2, 0, 0, w / 2, 0, 0, w / 2, 0, w, -w / 2, 0, 0, w / 2, 0, w, -w / 2, 0, w);
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
export function archShape(w, h, s = new T.Shape()) {
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2, -h / 2);
  s.lineTo(w / 2, h / 2 - w / 2);
  s.absarc(0, h / 2 - w / 2, w / 2, 0, PI, false);
  s.lineTo(-w / 2, -h / 2);
  return s;
}
export const CELLSIZE = 85;
export function put(kind, X, Y, Z, rot, w, h, d, color = 0xffffff, tilt = 0) {
  let cell = game.kitCell || Math.floor(X / CELLSIZE) + ',' + Math.floor(Z / CELLSIZE),
    k = kind + '|' + cell;
  // Ausserhalb des begehbaren Gebiets genügen die einfachen Formen
  if (!game.bins.has(k)) game.bins.set(k, []);
  kitO.position.set(X, Y, Z);
  kitO.rotation.set(0, rot, tilt, 'YXZ');
  kitO.scale.set(w, h, d);
  kitO.updateMatrix();
  game.bins.get(k).push(kitO.matrix.clone(), color);
}
export const facadeMeshes = [];
export function buildFacades() {
  for (let [k, list] of game.bins) {
    let [kind, cell] = k.split('|'),
      [geo, m] = KIT[kind],
      o = new T.InstancedMesh(geo, m, list.length / 2),
      c = new T.Color();
    for (let i = 0; i < list.length; i += 2) {
      o.setMatrixAt(i / 2, list[i]);
      o.setColorAt(i / 2, c.set(list[i + 1]));
    }
    o.computeBoundingSphere();
    o.matrixAutoUpdate = false;
    o.castShadow = kind == 'part';
    o.receiveShadow = kind != 'pane' && kind != 'curtain';
    S.add(o);
    let [cx, cz] = cell.split(',').map((n) => (+n + 0.5) * CELLSIZE);
    facadeMeshes.push({ o, cx, cz, kind });
  }
  game.bins.clear();
}
export const detailScale = { value: 1 };
export function facadeDetail() {
  for (let { o, cx, cz, kind } of facadeMeshes) {
    let d = hypot(
        Math.max(0, Math.abs(cx - C.position.x) - CELLSIZE / 2),
        Math.max(0, Math.abs(cz - C.position.z) - CELLSIZE / 2),
      ),
      k = detailScale.value,
      near = d < DETAIL.near * k;
    if (kind == 'frame' || kind == 'sash' || kind == 'shutter') o.visible = near;
    else if (kind == 'frameFar' || kind == 'shutterFar') o.visible = !near && d < DETAIL.far * k;
    else if (kind == 'hood' || kind == 'trim') o.visible = d < DETAIL.hood * k;
    // In den leichteren Stufen auch Kästen, Vorhänge und Bögen nur bis mittlere Entfernung
    else if (kind != 'pane') o.visible = d < (kind == 'part' ? DETAIL.part : DETAIL.small) * k;
  }
}
export function signMat(text, bg, fg = '#fff4dc') {
  let k = text + bg;
  return (signMat[k] ||= placed(
    tex(512, 64, (g, f) => {
      f(0, 0, 512, 64, bg);
      g.fillStyle = fg;
      g.font = 'bold 42px Georgia';
      g.textAlign = 'center';
      g.fillText(text, 256, 46, 490);
    }),
  ));
}
// Leinwände der Schilder freigeben, die keine eigene Fläche mehr haben, weil sie auf eine Tafel kopiert sind. Beim nächsten Gebrauch entstehen sie neu
export function releaseSigns(isInUse) {
  for (let k of Object.keys(signMat)) {
    let t = signMat[k].map;
    if (isInUse(t)) continue;
    delete signMat[k];
    releaseCanvas(t.image);
  }
}
// Zufall je Haus, damit es bei jedem Laden gleich aussieht
export function dice(n) {
  let s = (Math.abs(Math.round(+n)) % 2147483646) + 1;
  for (let i = 0; i < 4; i++) s = (s * 16807) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function houseStyle(id, plain) {
  let r = dice(id),
    of = (a) => a[Math.floor(r() * a.length)],
    kind = plain ? 'plain' : r() < 0.13 ? 'timber' : r() < 0.34 ? 'city' : 'town';
  return {
    kind,
    wall: plain
      ? whiteWall
      : kind == 'timber'
        ? plaster[[1, 7, 0][Math.floor(r() * 3)]]
        : kind == 'city'
          ? plaster[[0, 1, 2, 9, 11, 7][Math.floor(r() * 6)]]
          : of(plaster),
    stone: of(STONE),
    shutter: kind == 'city' || plain || r() < 0.25 ? null : of(SHUTTERS),
    axis: 2.35 + r() * 0.75,
    w: 0.98 + r() * 0.2,
    h: 1.6 + r() * 0.25,
    hood: kind == 'city' || r() < 0.25,
    beam: of([0x5b3a26, 0x6d2f22, 0x4a3527]),
    shop: r() < 0.8,
    r,
    of,
  };
}
// Eine Hausseite. side: {party: Nachbar angebaut, street: liegt an einer Strasse}
export function facade(x, z, u, v, H, dir, st, side, key, canShop = true) {
  let l = hypot(u - x, v - z),
    a = atan2(z - v, u - x),
    rot = a + (dir < 0 ? PI : 0),
    { r, of } = st;
  let y0 = side.base || 0;
  H -= y0;
  let lift = side.bare ? 0.04 : 0,
    pt = (m, y, d = 0) => [
      (x + u) / 2 + m * cos(rot) + (d + lift) * sin(rot),
      y0 + y,
      (z + v) / 2 - m * sin(rot) + (d + lift) * cos(rot),
    ];
  let add = (kind, m, y, d, w, h, t, c, tilt) => {
    let [X, Y, Z] = pt(m, y, d);
    put(kind, X, Y, Z, rot, w, h, t, c, tilt);
  };
  let wallQuad = (M, L, R, b, t, d = 0) =>
    (side.bare && M !== stoneWall && M !== st.base) ||
    quad(M, pt(L, b, d), pt(R, b, d), pt(R, t, d), pt(L, t, d), (R - L) / 3, (t - b) / 3);
  if (side.party || (l < 1.5 && (side.raised || H < 6))) {
    wallQuad(st.wall, -l / 2, l / 2, 0, H);
    return;
  }
  if (l < 1.5)
    return cornerPiece(l, side.corner ? side.corner.eave - y0 : H, st, side, canShop, add, pt, wallQuad);
  let sign = SHOP_SIGNS[key],
    shop = !side.raised && canShop && (sign || (side.street && st.shop && l > (st.own ? 2.6 : 4.2))),
    gh = side.raised ? 0.2 : shop ? Math.min(4.3, H * 0.4) : Math.min(3.5, H * 0.36);
  if (sign) gh = Math.min(4.6, H * 0.42);
  let n = st.floors || Math.max(1, Math.round((H - gh) / 3.15)),
    fh = (H - gh - 0.35) / n;
  wallQuad(st.wall, -l / 2, l / 2, shop ? gh : 0, H);
  let cols = Math.max(1, Math.floor((l - 0.5) / st.axis)),
    step = l / cols,
    w = Math.min(st.w, step * 0.52),
    h = Math.min(st.h, fh * 0.66);
  if (st.mural)
    quad(
      muralMat(),
      pt(-l / 2, gh, 0.01),
      pt(l / 2, gh, 0.01),
      pt(l / 2, H, 0.01),
      pt(-l / 2, H, 0.01),
      1,
      1,
    );
  let window = (m, y, W, Hh, d = 0.04, shut = true) => {
    if (shut && st.group > 1) {
      let k = st.group,
        g = Math.min(W * 0.86 + 0.12, (step * 0.8) / k);
      for (let i = 0; i < k; i++) window(m + (i - (k - 1) / 2) * g, y, g - 0.13, Hh, d, false);
      if (st.shutter && step > g * k + W)
        for (let s of [-1, 1])
          for (let t of ['shutter', 'shutterFar'])
            add(t, m + s * ((g * k) / 2 + 0.3), y, 0.025, 0.5, Hh * 1.02, 1, st.shutter);
      return;
    }
    let dim = 0.72 + r() * 0.28,
      g = new T.Color(dim, dim, dim).getHex();
    add(r() < 0.45 ? 'curtain' : 'pane', m, y, d, W, Hh, 1, g);
    add('frame', m, y, d - 0.025, W, Hh, 1, st.stone);
    add('sash', m, y, d - 0.025, W, Hh, 1, st.sash || 0xffffff);
    add('frameFar', m, y, d, W, Hh, 1, st.stone);
    if (st.hood && shut) add('hood', m, y + Hh / 2 + 0.13, 0, W, 1, 1, st.stone);
    if (st.shutter && shut && step > W * 2.05)
      for (let s of [-1, 1])
        for (let k of ['shutter', 'shutterFar'])
          add(k, m + s * (W * 0.62 + W * 0.26), y, 0.025, W * 0.5, Hh * 1.02, 1, st.shutter);
  };
  // Erker und Balkone nur an Strassen
  let balcony = !st.own && side.street && st.kind == 'city' && l > 7 && r() < 0.6;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < cols; j++) {
      let m = (j + 0.5) * step - l / 2,
        y = gh + 0.15 + fh * (i + 0.5);
      if (
        side.main &&
        st.oriel &&
        (st.own || (l > 6 && n > 1)) &&
        i >= (st.oriel.from || 0) &&
        i < (st.oriel.from || 0) + st.oriel.floors &&
        Math.abs(m - st.oriel.at * l) <
          (st.oriel.W + Math.min((w * 0.86 + 0.12) * (st.group || 1), step * 0.8)) / 2 - 0.1
      )
        continue;
      window(m, y, w, h);
      if (balcony && (j == Math.floor(cols / 2) || (cols > 5 && j == 1)) && i < n - 1) {
        add('part', m, y - h / 2 - 0.2, 0.5, w * 1.9, 0.14, 1, st.stone);
        add('part', m, y - h / 2 + 0.82, 0.95, w * 1.9, 0.06, 0.06, 0x24262a);
        for (let q = 0; q < 9; q++)
          add('trim', m + (q / 8 - 0.5) * w * 1.84, y - h / 2 + 0.34, 0.95, 0.03, 0.95, 0.03, 0x24262a);
        for (let s of [-1, 1]) {
          add('part', m + s * w * 0.94, y - h / 2 + 0.82, 0.5, 0.05, 0.06, 0.95, 0x24262a);
          add('part', m + s * w * 0.94, y - h / 2 + 0.34, 0.5, 0.03, 0.95, 0.03, 0x24262a);
          add('part', m + s * w * 0.6, y - h / 2 - 0.42, 0.25, 0.16, 0.34, 0.4, st.stone);
        }
      }
    }
  let bow = side.main && st.oriel && (st.own || (l > 6 && n > 1));
  if (bow && !st.own) st.oriel.floors = Math.min(st.oriel.floors, n - 1);
  if (bow) oriel(st.oriel, st.oriel.at * l, gh, fh, Math.min(H - gh, 99), h, add, pt, rot);
  if (side.main && st.band)
    for (let i = 0; i < n; i++)
      add('part', 0, gh + 0.15 + fh * (i + 0.5) - h / 2 - 0.16, 0.05, l, 0.12, 0.12, st.stone);
  let attic = st.own
    ? side.main && st.dormers
    : st.attic && side.tiled && side.street && !side.raised && side.ridge - side.base - H < 0.8 && l > 5
      ? Math.floor(l / 4.2)
      : 0;
  for (let i = 0; i < attic; i++) {
    let m = ((i + 0.5) * l) / attic - l / 2;
    add('part', m, H + 1.05, -0.7, 1.35, 1.5, 2.2, st.dormerColor || 0x6b5148);
    window(m, H + 1.1, 0.85, 1.05, -0.68, false);
    add('hip', m, H + 1.78, -2.4, 1.5, 0.7, 1.45, 0x6a4536);
  }
  if (side.main && st.lamp && l > 4) wallLamp(st.lamp * l, gh + 1.3, add);
  if (st.kind == 'timber') {
    for (let i = 0; i <= n; i++) add('part', 0, gh + 0.05 + i * fh, 0.04, l, 0.2, 0.1, st.beam);
    for (let j = 0; j <= cols; j++)
      add(
        'part',
        Math.max(-l / 2 + 0.1, Math.min(l / 2 - 0.1, j * step - l / 2)),
        (gh + H) / 2,
        0.035,
        0.17,
        H - gh,
        0.09,
        st.beam,
      );
    for (let i = 0; i < n; i++)
      for (let j of [0, cols - 1]) {
        let s = j ? 1 : -1,
          k = Math.max(0.2, (step - w) / 2 - 0.2),
          m = (j + 0.5) * step - l / 2 + s * (w / 2 + 0.16 + k / 2);
        add(
          'part',
          m,
          gh + 0.05 + fh * (i + 0.5),
          0.03,
          0.13,
          hypot(fh - 0.2, k),
          0.07,
          st.beam,
          -s * atan2(k, fh - 0.2),
        );
      }
  } else {
    add('part', 0, gh + 0.02, 0.07, l, 0.24, 0.18, st.stone);
    if (st.kind == 'city') {
      for (let s of [-1, 1])
        for (let q = 0; q < (H - gh) / 0.62; q++)
          add(
            'trim',
            s * (l / 2 - (q % 2 ? 0.22 : 0.3)),
            gh + 0.45 + q * 0.62,
            0.03,
            q % 2 ? 0.44 : 0.6,
            0.54,
            0.07,
            st.stone,
          );
      if (n > 2) add('part', 0, gh + 0.1 + fh * (n - 1), 0.05, l, 0.13, 0.13, st.stone);
    }
  }
  // Dachgesims
  add('part', 0, H - 0.14, 0.1, l + 0.1, 0.3, 0.26, st.kind == 'timber' ? st.beam : st.stone);
  if (!side.bare) add('part', 0, H + 0.02, 0.26, l + 0.3, 0.12, 0.6, 0x5a4c40);
  if (side.ridge - y0 - H > 2.6 && l > 4)
    window(0, H + (side.ridge - y0 - H) * 0.36, Math.min(w, 0.9), Math.min(h, 1.3), 0.04, false);
  if (side.main && st.plate) {
    let [X, Y, Z] = pt(-l / 2 + 0.7, gh + 0.7, 0.75);
    put('part', ...pt(-l / 2 + 0.7, gh + 1.1, 0.6), rot, 0.04, 0.04, 1.2, 0x26282a);
    for (let s of [-1, 1]) {
      let m = signMat(st.plate, '#20282c', '#e8c66a'),
        q = (a, b) => pt(-l / 2 + 0.7 + s * 0.02, gh + 0.7 + b * 0.17, 0.65 - a * 0.55 * s);
      quad(m, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), 1, 1);
    }
  }
  if (shop) shopWindow(l, gh, st, sign, add, pt, wallQuad, side);
  else if (!side.raised) {
    add('part', 0, 0.1, 0.04, l, 1, 0.1, 0x9d9484);
    let door = side.street || r() < 0.4 ? Math.floor(r() * cols) : -1;
    for (let j = 0; j < cols; j++) {
      let m = (j + 0.5) * step - l / 2;
      if (j == door) {
        add('part', m, 1.25, 0.02, 1.3, 2.5, 0.12, st.stone);
        add('part', m, 1.16, 0.06, 1.02, 2.28, 0.1, of([0x4a3323, 0x31463c, 0x59332a, 0x3c4650]));
        add('pane', m, 2.02, 0.12, 0.7, 0.42, 1, 0xffffff);
      } else window(m, gh * 0.56, w, Math.min(h, gh * 0.44), 0.04, false);
    }
  }
}
// Schmales Stück einer runden Hausecke: führt Ladenfront, Bänder und Fensterreihen weiter
export function cornerPiece(l, H, st, side, canShop, add, pt, wallQuad) {
  let shop = canShop && side.street && st.shop,
    gh = shop ? Math.min(4.3, H * 0.4) : Math.min(3.5, H * 0.36),
    n = st.floors || Math.max(1, Math.round((H - gh) / 3.15)),
    fh = (H - gh - 0.35) / n,
    h = Math.min(st.h, fh * 0.66),
    W = l + 0.06,
    part = (y, d, b, t, c) => add('part', 0, y, d / 2, W, b, d, c);
  if (shop) {
    let bg = new T.Color(side.street && st.shops ? st.signColor || '#34383a' : '#4a4a44').getHex();
    quad(
      shopGlasses[windowKind(st, 0)],
      pt(-l / 2, 0.5, 0.03),
      pt(l / 2, 0.5, 0.03),
      pt(l / 2, gh - 0.98, 0.03),
      pt(-l / 2, gh - 0.98, 0.03),
      l / 3.2,
      1,
    );
    part(0.1, 0.14, 1, 0, st.stone);
    part(gh - 0.98, 0.11, 0.09, 0, 0x36423c);
    part(gh - 0.55, 0.25, 0.62, 0, bg);
    part(gh - 0.2, 0.4, 0.12, 0, st.stone);
    if (l > 0.7) add('part', l / 2, (gh - 0.48) / 2, 0.06, 0.07, gh - 1.4, 0.12, 0x36423c);
  } else part(0.1, 0.1, 1, 0, 0x9d9484);
  if (side.corner ? side.corner.window : l > 0.62)
    for (let i = 0; i < n; i++) {
      let y = gh + 0.15 + fh * (i + 0.5),
        w = Math.min(st.w, Math.max(0.72, l * 0.72));
      add('pane', 0, y, 0.09, w, h, 1, 0xd4d8da);
      for (let k of ['frame', 'frameFar']) add(k, 0, y, 0.065, w, h, 1, st.stone);
      add('sash', 0, y, 0.065, w, h, 1, st.sash || 0xffffff);
    }
  part(gh + 0.02, 0.16, 0.24, 0, st.stone);
  part(H - 0.14, 0.23, 0.3, 0, st.kind == 'timber' ? st.beam : st.stone);
}
// Auslage passend zum Laden, sonst zufällig
export function windowKind(st, i) {
  let k = measured.names.kinds[st.shops?.[i]];
  return k ?? Math.floor(st.r() * 3);
}
// Gemalte und geschnitzte Felder an Erkern (eigene Zeichnungen)
export function motif(name, bg, ink, gold = '#d9ac45') {
  let k = name + bg + ink;
  return (motif[k] ||= placed(
    tex(256, 96, (g, f) => {
      f(0, 0, 256, 96, bg);
      g.strokeStyle = gold;
      g.lineWidth = 4;
      g.strokeRect(5, 5, 246, 86);
      let curl = (X, Y, s, w = 1) => {
        g.strokeStyle = ink;
        g.lineWidth = 7;
        g.beginPath();
        for (let i = 0; i < 34; i++) {
          let a = i * 0.3,
            r = (34 - i) * 0.95 * w;
          g.lineTo(X + s * (r * cos(a) - 20), Y + r * sin(a));
        }
        g.stroke();
        g.fillStyle = ink;
        for (let i = 0; i < 6; i++) {
          let a = i * 1.1;
          g.beginPath();
          g.ellipse(X + s * (34 * w * cos(a) - 20), Y + 32 * w * sin(a), 12, 5, a * s, 0, 7);
          g.fill();
        }
      };
      let disc = (X, Y, r, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(X, Y, r, 0, 7);
        g.fill();
      };
      if (name == 'ranken') {
        curl(62, 48, 1);
        curl(194, 48, -1);
        disc(128, 34, 9, '#d9b9a0');
        g.fillStyle = '#b9b2c6';
        g.fillRect(119, 42, 18, 38);
      }
      if (name == 'stern') {
        curl(56, 50, 1, 0.9);
        curl(200, 50, -1, 0.9);
        disc(128, 48, 30, ink);
        disc(128, 48, 24, bg);
        g.fillStyle = gold;
        g.beginPath();
        for (let i = 0; i < 12; i++) {
          let r = i % 2 ? 9 : 25,
            a = (i * PI) / 6;
          g.lineTo(128 + r * sin(a), 48 - r * cos(a));
        }
        g.fill();
      }
      if (name == 'baeren') {
        for (let s of [-1, 1]) {
          disc(128 + s * 48, 54, 19, '#5a3a40');
          disc(128 + s * 38, 30, 11, '#5a3a40');
          g.strokeStyle = gold;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(128 + s * 80, 18);
          g.lineTo(128 + s * 66, 84);
          g.stroke();
          curl(128 + s * 104, 50, -s, 0.45);
        }
        disc(128, 52, 23, gold);
        disc(128, 52, 15, '#efe3c4');
      }
      if (name == 'blumen') {
        g.strokeStyle = '#4f7a44';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(30, 60);
        g.bezierCurveTo(80, 20, 170, 90, 226, 40);
        g.stroke();
        for (let i = 0; i < 9; i++) {
          let X = 34 + i * 23,
            Y = 48 + 13 * sin(i * 1.7);
          disc(X, Y, 6, i % 3 ? '#4f7a44' : '#c23b3b');
        }
        disc(128, 40, 10, '#d08a2e');
      }
      if (name == 'wappen')
        for (let [X, c] of [
          [70, '#2f6aa0'],
          [128, '#d9a63a'],
          [186, '#3d7ab5'],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(X - 20, 22);
          g.lineTo(X + 20, 22);
          g.lineTo(X + 18, 56);
          g.lineTo(X, 76);
          g.lineTo(X - 18, 56);
          g.fill();
          g.fillStyle = '#f3efe2';
          g.fillRect(X - 16, 38, 32, 8);
        }
      if (name == 'girlande') {
        g.strokeStyle = gold;
        g.lineWidth = 5;
        g.beginPath();
        for (let i = 0; i < 4; i++) g.arc(38 + i * 60, 26, 30, PI * 0.95, 0.05, true);
        g.stroke();
        for (let X of [68, 128, 188]) {
          disc(X, 54, 19, gold);
          disc(X, 54, 12, '#cfc3a0');
        }
      }
      if (name == 'schnitzwerk')
        for (let j = 0; j < 3; j++) {
          let X = 44 + j * 84;
          g.fillStyle = '#4f2c10';
          g.fillRect(X - 34, 14, 68, 68);
          for (let i = 0; i < 14; i++) {
            let a = i * 2.4,
              r = i * 2.1;
            disc(X + r * cos(a), 48 + r * sin(a), 6, i % 2 ? gold : ink);
          }
        }
      if (name == 'feld')
        for (let j = 0; j < 2; j++) {
          g.fillStyle = ink;
          g.fillRect(22 + j * 112, 20, 100, 56);
        }
    }),
  ));
}
// Wandbild mit eigenen Formen: Hügel, Sonne, Bäume, blaue Bänder
export function muralMat() {
  return (muralMat.m ||= placed(
    tex(512, 1024, (g, f) => {
      let l = g.createLinearGradient(0, 0, 0, 1024);
      ['#d98f6a', '#7fa9b5', '#6f9fb8', '#8fb0a0', '#c7ad74'].forEach((c, i) => l.addColorStop(i / 4, c));
      f(0, 0, 512, 1024, l);
      g.fillStyle = '#f0b25a';
      g.beginPath();
      g.arc(410, 300, 46, 0, 7);
      g.fill();
      for (let i = 0; i < 5; i++) {
        g.fillStyle = ['#c98f55aa', '#7f9f6aaa', '#5f86a8aa', '#b5796aaa', '#6fa08caa'][i];
        g.beginPath();
        g.moveTo(0, 420 + i * 120);
        for (let x = 0; x <= 512; x += 32) g.lineTo(x, 400 + i * 120 + 46 * sin(x / 70 + i * 1.9));
        g.lineTo(512, 1024);
        g.lineTo(0, 1024);
        g.fill();
      }
      g.lineWidth = 34;
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = ['#3f72b0cc', '#6f8fd0cc', '#2f5f96cc'][i];
        g.beginPath();
        g.moveTo(216 + i * 34, 90);
        g.bezierCurveTo(190 + i * 40, 380, 300 - i * 20, 560, 236 + i * 30, 930);
        g.stroke();
      }
      for (let i = 0; i < 46; i++) {
        let X = rand() * 512,
          Y = 440 + rand() * 560;
        g.fillStyle = ['#e0a24acc', '#d5694acc', '#4f8a5ecc', '#e8d9a6cc'][i % 4];
        g.beginPath();
        g.ellipse(X, Y, 6 + rand() * 11, 14 + rand() * 12, rand() * 3, 0, 7);
        g.fill();
      }
    }),
  ));
}
// Gemauerter oder hölzerner Erker nach Angaben: {at,W,floors,from,body,panel:[Motiv,Grund,Farbe],trim,roof,roofColor,sash}
export function oriel(o, m, gh, fh, max, h, add, pt, rot) {
  let b = gh + 0.5 + fh * (o.from || 0),
    k = o.floors,
    D = o.depth || 0.95,
    W = o.W,
    t = b + fh * k - 0.6,
    trim = o.trim || o.body,
    wins = o.wins || 3;
  add('part', m, (b + t) / 2, D / 2 - 0.05, W - 0.16, t - b, D - 0.1, o.body);
  for (let i = 0; i < k; i++) {
    let y = b + (i * (t - b)) / k,
      f = (t - b) / k,
      ph = f * 0.34,
      wy = y + ph + 0.14 + (f - ph - 0.34) / 2,
      wh = f - ph - 0.44;
    for (let [Y, e, q] of [
      [y + 0.06, 0.18, 0.12],
      [y + ph, 0.1, 0.1],
      [y + f - 0.1, 0.14, 0.2],
    ])
      add('part', m, Y, (D + e / 2) / 2, W + e, q, D + e / 2, trim);
    // Brüstungsfeld vorne und an den Seiten, darüber die Fenster
    let M = motif(...o.panel),
      Q = (a, c, lo, hi, d) => quad(M, pt(a, lo, d), pt(c, lo, d), pt(c, hi, d), pt(a, hi, d), 1, 1);
    Q(m - W / 2 + 0.2, m + W / 2 - 0.2, y + 0.14, y + ph - 0.05, D + 0.015);
    for (let s of [-1, 1]) {
      let X = m + s * (W / 2 - 0.065),
        a = s > 0 ? D - 0.1 : 0.1,
        c = s > 0 ? 0.1 : D - 0.1;
      quad(
        M,
        pt(X, y + 0.14, a),
        pt(X, y + 0.14, c),
        pt(X, y + ph - 0.05, c),
        pt(X, y + ph - 0.05, a),
        0.45,
        1,
      );
      add('part', m + s * (W / 2 - 0.08), y + f / 2, D - 0.05, 0.17, f, 0.17, trim);
      add('trim', m + s * (W / 2 - 0.08), y + ph * 0.55, D + 0.04, 0.1, ph * 0.6, 0.06, o.accent || trim);
      add('trim', m + s * (W / 2 - 0.08), wy, D + 0.04, 0.07, wh * 0.8, 0.05, o.accent || trim);
      let [X2, Y2, Z2] = pt(m + s * (W / 2 - 0.06), wy, D / 2);
      put('pane', X2, Y2, Z2, rot + (s * PI) / 2, D - 0.3, wh, 1, 0xd8dde0);
      put('sash', X2, Y2, Z2, rot + (s * PI) / 2, D - 0.3, wh, 1, o.sash || 0xffffff);
    }
    let w = (W - 0.42) / wins;
    for (let j = 0; j < wins; j++) {
      let X = m + (j - (wins - 1) / 2) * w;
      add(j % 2 ? 'curtain' : 'pane', X, wy, D - 0.03, w - 0.1, wh, 1, 0xe4e8ea);
      add('sash', X, wy, D - 0.045, w - 0.1, wh, 1, o.sash || 0xffffff);
      if (j) add('trim', X - w / 2, wy, D + 0.03, 0.09, wh, 0.06, o.accent || trim);
    }
  }
  // Konsolen und Dach
  for (let j of wins > 2 ? [-1, 0, 1] : [-1, 1]) {
    let X = m + j * (W / 2 - 0.28);
    add('part', X, b - 0.14, D * 0.43, 0.24, 0.22, D * 0.86, o.console || trim);
    add('part', X, b - 0.32, D * 0.29, 0.21, 0.2, D * 0.58, o.console || trim);
    add('part', X, b - 0.48, D * 0.16, 0.18, 0.16, D * 0.32, o.console || trim);
  }
  add('part', m, t + 0.06, (D + 0.16) / 2, W + 0.34, 0.14, D + 0.16, trim);
  if (o.roof == 'balkon') {
    add('part', m, t + 0.16, (D + 0.1) / 2, W + 0.2, 0.08, D + 0.1, 0x8a9094);
    add('part', m, t + 1.05, D + 0.08, W + 0.1, 0.05, 0.05, 0x33383a);
    for (let j = 0; j < 13; j++)
      add('trim', m + (j / 12 - 0.5) * W, t + 0.62, D + 0.08, 0.035, 0.85, 0.035, 0x33383a);
    for (let s of [-1, 1]) {
      add('part', m + (s * W) / 2, t + 1.05, D / 2, 0.05, 0.05, D, 0x33383a);
      for (let j = 1; j < 4; j++)
        add('trim', m + (s * W) / 2, t + 0.62, (D * j) / 4, 0.035, 0.85, 0.035, 0x33383a);
    }
  } else if (o.roof != 'flach') {
    let c = o.roofColor || 0x6f9f88;
    add(
      o.roof == 'walm' ? 'hip' : 'bell',
      m,
      t + 0.12,
      0,
      W * 0.98,
      o.roof == 'walm' ? 0.95 : 1.05,
      D + 0.12,
      c,
    );
    if (o.spire) add('part', m, t + 1.6, D * 0.4, 0.05, 1.1, 0.05, c);
  }
}
// Laterne an geschwungenem Wandarm
export function wallLamp(m, y, add) {
  add('part', m, y, 0.58, 0.05, 0.05, 1.15, 0x1e2224);
  add('part', m, y - 0.45, 0.06, 0.07, 1, 0.07, 0x1e2224);
  add('part', m, y - 0.25, 0.36, 0.04, 0.04, 0.72, 0x1e2224);
  add('part', m, y + 0.12, 1.15, 0.3, 0.05, 0.34, 0x1e2224);
  add('part', m, y + 0.42, 1.15, 0.27, 0.5, 0.28, 0xf2ead2);
  for (let a of [-1, 1])
    for (let d of [1.01, 1.29]) add('trim', m + a * 0.14, y + 0.42, d, 0.035, 0.52, 0.035, 0x1e2224);
  add('bell', m, y + 0.68, 0.98, 0.38, 0.34, 0.36, 0x1e2224);
}
export const shopAwnings = {};
export function shopWindow(l, gh, st, sign, add, pt, wallQuad, side) {
  let { r, of } = st,
    bays = Math.max(1, Math.round(l / 3.3)),
    step = l / bays,
    pier = of(STONE),
    trade = sign ? null : TRADES[Math.floor(r() * TRADES.length)],
    own = side.street && st.shops,
    bg = own ? st.signColor || '#34383a' : sign ? sign[1] : trade[1];
  if (st.own) pier = st.stone;
  wallQuad(st.base || stoneWall, -l / 2, l / 2, 0, gh);
  for (let j = 0; j <= bays; j++)
    add(
      'part',
      Math.max(-l / 2 + 0.24, Math.min(l / 2 - 0.24, j * step - l / 2)),
      gh / 2 - 0.4,
      0.1,
      j % bays ? 0.42 : 0.48,
      gh,
      0.24,
      pier,
    );
  let one = of([0, 1, 2]),
    views = own ? own.map((_, i) => windowKind(st, i)) : [one],
    door = Math.floor(r() * bays),
    top = gh - 0.98,
    frame = of([0x2b2a28, 0x4b3a2b, 0x36423c, 0x5b5348]);
  for (let j = 0; j < bays; j++) {
    let m = (j + 0.5) * step - l / 2,
      W = step - 0.5,
      low = j == door ? 0.06 : 0.5;
    quad(
      shopGlasses[views[Math.floor((j * views.length) / bays)]],
      pt(m - W / 2, low, 0.03),
      pt(m + W / 2, low, 0.03),
      pt(m + W / 2, top, 0.03),
      pt(m - W / 2, top, 0.03),
      Math.max(0.5, W / 3.2),
      1,
    );
    if (low > 0.1) add('part', m, 0.05, 0.07, W, 0.9, 0.14, pier);
    add('part', m, top, 0.06, W, 0.09, 0.1, frame);
    add('part', m, low + 0.03, 0.06, W, 0.06, 0.1, frame);
    for (let q of j == door ? [-0.5, -0.17, 0.17, 0.5] : [-0.5, 0, 0.5])
      add('part', m + q * W, (low + top) / 2, 0.06, 0.07, top - low, 0.1, frame);
    if (j == door) add('part', m + 0.1 * W, 1.1, 0.12, 0.04, 0.5, 0.05, 0xcbb886);
  }
  // Schildband und Schriftzüge
  add('part', 0, gh - 0.55, 0.14, l - 0.1, 0.62, 0.22, new T.Color(bg).getHex());
  add('part', 0, gh - 0.2, 0.2, l + 0.06, 0.12, 0.4, pier);
  let W = Math.min(l * 0.8, sign ? 5.2 : 3.2),
    y = gh - 0.55;
  if (own)
    (side.main || l > 5) &&
      (side.main || st.own ? own : own.slice(0, 1)).forEach((t, i) => {
        let k = side.main || st.own ? own.length : 1,
          c = ((i + 0.5) * l) / k - l / 2,
          W = Math.min((l / k) * 0.86, 4.4);
        quad(
          signMat(t, bg, st.signText),
          pt(c - W / 2, y - 0.28, 0.256),
          pt(c + W / 2, y - 0.28, 0.256),
          pt(c + W / 2, y + 0.28, 0.256),
          pt(c - W / 2, y + 0.28, 0.256),
          1,
          1,
        );
      });
  else
    quad(
      signMat(sign ? sign[0] : trade[0], bg, sign?.[2]),
      pt(-W / 2, y - 0.28, 0.256),
      pt(W / 2, y - 0.28, 0.256),
      pt(W / 2, y + 0.28, 0.256),
      pt(-W / 2, y + 0.28, 0.256),
      1,
      1,
    );
  if (own) {
    if (st.awning != null) {
      let c = st.awning,
        e = (shopAwnings[c] ||= placed(null, c));
      quad(
        e,
        pt(-l / 2 + 0.3, gh - 1, 1.5),
        pt(l / 2 - 0.3, gh - 1, 1.5),
        pt(l / 2 - 0.3, gh - 0.24, 0.3),
        pt(-l / 2 + 0.3, gh - 0.24, 0.3),
        1,
        1,
      );
      quad(
        e,
        pt(l / 2 - 0.3, gh - 1.01, 1.5),
        pt(-l / 2 + 0.3, gh - 1.01, 1.5),
        pt(-l / 2 + 0.3, gh - 0.25, 0.3),
        pt(l / 2 - 0.3, gh - 0.25, 0.3),
        1,
        1,
      );
      if (side.main) {
        let k = own.length,
          ink = new T.Color(c).getHSL({}).l > 0.45 ? '#3a3630' : '#f2e9d2';
        own.forEach((t, i) => {
          let a = -l / 2 + 0.3 + (i * (l - 0.6)) / k,
            b = a + (l - 0.6) / k,
            w = Math.min(b - a, 3.4),
            q = (b - a - w) / 2;
          quad(
            signMat(t, '#' + new T.Color(c).getHexString(), ink),
            pt(a + q, gh - 1.28, 1.52),
            pt(b - q, gh - 1.28, 1.52),
            pt(b - q, gh - 0.98, 1.52),
            pt(a + q, gh - 0.98, 1.52),
            1,
            1,
          );
        });
      }
      add('part', 0, gh - 1.13, 1.5, l - 0.6, 0.3, 0.03, c);
    }
  } else if (r() < 0.4) {
    let c = of([0x8a2f33, 0x2f5d4b, 0xd9c8a0, 0x3b5470]),
      e = (shopAwnings[c] ||= placed(null, c));
    for (let j = 0; j < bays; j++)
      if (j != door || bays < 2) {
        let m = (j + 0.5) * step - l / 2,
          W = step * 0.46;
        quad(
          e,
          pt(m - W, top - 0.35, 1.15),
          pt(m + W, top - 0.35, 1.15),
          pt(m + W, top + 0.12, 0.2),
          pt(m - W, top + 0.12, 0.2),
          1,
          1,
        );
        add('part', m, top - 0.43, 1.14, W * 2, 0.17, 0.03, c);
      }
  }
  if (!own && r() < 0.35) {
    let [X, Y, Z] = pt(l / 2 - 0.5, gh + 1, 0.55);
    put('part', X, Y, Z, rotOf(pt), 0.07, 0.75, 0.75, new T.Color(bg).getHex());
    put('part', ...pt(l / 2 - 0.5, gh + 1.44, 0.45), rotOf(pt), 0.05, 0.05, 0.95, 0x26282a);
  }
}
export function rotOf(pt) {
  let a = pt(0, 0, 0),
    b = pt(0, 0, 1);
  return atan2(b[0] - a[0], b[2] - a[2]);
}
// Kirchenwand: Pilaster und hohe Rundbogenfenster
export function churchWindow(X, Y, Z, rot, w, h) {
  put('arch', X + 0.03 * sin(rot), Y, Z + 0.03 * cos(rot), rot, w, h / 1.9, 1, 0xc8d0d4);
  put('ring', X, Y, Z, rot, w * 1.02, h / 1.88, 1, 0xbfae8b);
  for (let i = 1; i < 5; i++)
    put(
      'part',
      X + 0.05 * sin(rot),
      Y - h / 2 + (i * h) / 5.6,
      Z + 0.05 * cos(rot),
      rot,
      w,
      0.06,
      0.05,
      0x8f897c,
    );
  put('part', X + 0.05 * sin(rot), Y - 0.1 * h, Z + 0.05 * cos(rot), rot, 0.06, h * 0.8, 0.05, 0x8f897c);
}
export function setup() {
  plaster = PLASTER.map((c) => placed(plasterTex(16), c));
  stoneWall = placed(plasterTex(20, true), 0xd6c9af);
  churchWall = placed(plasterTex(18, true), 0xe2d6bd);
  whiteWall = placed(plasterTex(12), 0xf4f0e6);
  paneMat = new T.MeshStandardMaterial({ map: glassTex(false), roughness: 0.28 });
  curtainMat = new T.MeshStandardMaterial({ map: glassTex(true), roughness: 0.35 });
  shopGlasses = [0, 1, 2, 3, 4, 5].map((v) => {
    let m = mat(
      tex(256, 256, (g, f) => {
        let l = g.createLinearGradient(0, 0, 0, 256);
        l.addColorStop(0, ['#6e6250', '#5d6467', '#6b5a4a', '#4a3a2c', '#6a675e', '#8a8d88'][v]);
        l.addColorStop(1, ['#39352d', '#2c3236', '#352b26', '#241c17', '#3a3833', '#55595a'][v]);
        f(0, 0, 256, 256, l);
        for (let i = 0; i < 4; i++) {
          let X = 32 + i * 64,
            r = g.createRadialGradient(X, 20, 2, X, 20, 60);
          r.addColorStop(0, '#ffe2a4cc');
          r.addColorStop(1, '#ffe2a400');
          f(X - 60, 0, 120, 90, r);
        }
        let cols = ['#8b5a48', '#5d7080', '#b59b6a', '#70805e', '#8d4a4a', '#c9bca2'];
        if (v == 0)
          for (let y of [120, 172, 224]) {
            f(8, y, 240, 4, '#2a241d');
            for (let i = 0; i < 11; i++) {
              let h = 14 + rand() * 24;
              f(14 + i * 21, y - h, 15, h, cols[Math.floor(rand() * 6)] + 'bb');
            }
          }
        if (v == 1)
          for (let i = 0; i < 3; i++) {
            let X = 44 + i * 84,
              c = cols[Math.floor(rand() * 6)];
            g.fillStyle = '#d8cdbb';
            g.beginPath();
            g.arc(X, 92, 10, 0, 7);
            g.fill();
            g.fillStyle = c;
            g.beginPath();
            g.moveTo(X - 22, 110);
            g.lineTo(X + 22, 110);
            g.lineTo(X + 15, 160);
            g.lineTo(X + 24, 206);
            g.lineTo(X - 24, 206);
            g.lineTo(X - 15, 160);
            g.fill();
            f(X - 2, 206, 4, 28, '#22201d');
          }
        if (v == 2) {
          f(14, 178, 228, 58, '#4a3a2c');
          for (let i = 0; i < 9; i++) {
            g.fillStyle = cols[i % 6] + 'cc';
            g.beginPath();
            g.arc(28 + i * 25, 170, 10, PI, 0);
            g.fill();
          }
          for (let i = 0; i < 3; i++) f(24 + i * 76, 60, 58, 44, '#ece2cd55');
        }
        if (v == 3) {
          f(0, 150, 256, 86, '#2e211a');
          for (let i = 0; i < 4; i++) {
            let X = 34 + i * 63;
            f(X - 1, 0, 2, 58, '#17110d');
            g.fillStyle = '#e9b765';
            g.beginPath();
            g.arc(X, 66, 13, PI, 0);
            g.fill();
            f(X - 20, 182, 40, 5, '#8b6238');
            f(X - 2, 187, 4, 46, '#5a3f27');
            for (let s of [-26, 20]) f(X + s, 164, 6, 68, '#4b2f20');
            f(X - 6, 170, 3, 12, '#dfe6e4aa');
            f(X + 5, 170, 3, 12, '#dfe6e4aa');
          }
          for (let i = 0; i < 22; i++) f(8 + i * 11, 112 - rand() * 16, 6, 22, cols[i % 6] + '88');
          f(4, 134, 248, 4, '#6b4a2c');
        }
        if (v == 4)
          for (let i = 0; i < 4; i++) {
            let X = 34 + i * 63,
              h = [46, 70, 38, 58][i];
            f(X - 22, 236 - h, 44, h, '#d9d2c4');
            f(X - 25, 232 - h, 50, 5, '#f1ece0');
            g.fillStyle = cols[Math.floor(rand() * 6)];
            g.beginPath();
            g.arc(X - 9, 222 - h, 8, 0, 7);
            g.fill();
            f(X + 3, 214 - h, 13, 17, cols[(i + 2) % 6]);
            g.strokeStyle = '#dcb765';
            g.lineWidth = 2;
            g.beginPath();
            g.arc(X, 120, 11, 0, 7);
            g.stroke();
          }
        if (v == 5) {
          for (let i = 0; i < 3; i++) {
            let X = 42 + i * 84;
            f(X - 24, 62, 48, 82, '#c9d3d4');
            f(X - 20, 66, 40, 74, '#9fb0b3');
            f(X - 26, 148, 52, 5, '#e9e6de');
            f(X - 13, 176, 26, 26, '#2d2f31');
            f(X - 3, 202, 6, 30, '#77797a');
          }
          g.fillStyle = '#4f7a4a';
          for (let i = 0; i < 9; i++) {
            g.beginPath();
            g.ellipse(238 + 10 * sin(i * 2), 190 - i * 6, 11, 5, i, 0, 7);
            g.fill();
          }
          f(230, 200, 18, 34, '#b9b2a4');
        }
        f(0, 236, 256, 20, '#2b2621');
        g.fillStyle = '#ffffff16';
        g.beginPath();
        g.moveTo(40, 0);
        g.lineTo(120, 0);
        g.lineTo(40, 256);
        g.lineTo(-40, 256);
        g.fill();
      }),
    );
    m.roughness = 0.35;
    m.userData.placed = true;
    return m;
  });
  shopGlass = shopGlasses[0];
  ringShape = archShape(1.3, 2.2);
  ringShape.holes.push(archShape(1, 1.9, new T.Path()));
  painted = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  flatColor = new T.MeshStandardMaterial({ roughness: 0.85 });
  KIT = {
    frame: [
      partGeo([
        [-0.56, 0, 0, 0.12, 1, 0.07, 0xffffff],
        [0.56, 0, 0, 0.12, 1, 0.07, 0xffffff],
        [0, 0.535, 0, 1.24, 0.075, 0.09, 0xffffff],
        [0, -0.54, 0, 1.34, 0.07, 0.17, 0xf3efe6],
      ]),
      painted,
    ],
    sash: [
      partGeo([
        [0, 0, 0.02, 0.05, 1, 0.02, 0xfffdf6, 1],
        [0, 0.2, 0.02, 1, 0.03, 0.02, 0xfffdf6, 1],
        [0, -0.16, 0.02, 1, 0.02, 0.02, 0xfffdf6, 1],
        [-0.475, 0, 0.02, 0.05, 1, 0.02, 0xfffdf6, 1],
        [0.475, 0, 0.02, 0.05, 1, 0.02, 0xfffdf6, 1],
        [0, 0.48, 0.02, 1, 0.035, 0.02, 0xfffdf6, 1],
        [0, -0.48, 0.02, 1, 0.035, 0.02, 0xfffdf6, 1],
      ]),
      painted,
    ],
    frameFar: [
      partGeo([
        [0, -0.01, -0.02, 1.28, 1.14, 0, 0xffffff, 1],
        [0, 0, 0.008, 0.06, 1, 0, 0xfffdf6, 1],
        [0, 0.2, 0.008, 1, 0.04, 0, 0xfffdf6, 1],
      ]),
      painted,
    ],
    shutterFar: [partGeo([[0, 0, 0, 1, 1, 0.02, 0xf0f0f0, 1]]), painted],
    hood: [
      partGeo([
        [0, 0.06, 0, 1.5, 0.07, 0.24, 0xffffff],
        [0, 0, 0, 1.3, 0.06, 0.13, 0xf0eade],
      ]),
      painted,
    ],
    bell: [
      roofGeo([
        [1.16, 0],
        [1.12, 0.1],
        [0.96, 0.24],
        [0.8, 0.5],
        [0.66, 0.75],
        [0.42, 0.93],
        [0.12, 1],
        [0, 1],
      ]),
      flatColor,
    ],
    hip: [
      roofGeo([
        [1.3, 0],
        [1.3, 0.08],
        [0.5, 0.72],
        [0.3, 0.8],
        [0, 1],
      ]),
      flatColor,
    ],
    pane: [new T.PlaneGeometry(1, 1), paneMat],
    curtain: [new T.PlaneGeometry(1, 1), curtainMat],
    shutter: [
      partGeo([
        [0, 0, 0, 1, 1, 0.045, 0xffffff],
        ...Array.from({ length: 7 }, (_, i) => [0, -0.4 + i * 0.135, 0.045, 0.8, 0.035, 0.02, 0xc9c9c9, 1]),
      ]),
      painted,
    ],
    part: [partGeo([[0, 0, -0.5, 1, 1, 1, 0xffffff]]), flatColor],
    trim: [partGeo([[0, 0, -0.5, 1, 1, 1, 0xffffff]]), flatColor],
    arch: [new T.ShapeGeometry(archShape(1, 1.9), 10), paneMat],
    ring: [
      new T.ExtrudeGeometry(ringShape, { depth: 0.16, bevelEnabled: false, curveSegments: 10 }),
      flatColor,
    ],
  };
  {
    let a = KIT.arch[0].attributes,
      p = a.position;
    for (let i = 0; i < p.count; i++) a.uv.setXY(i, p.getX(i) + 0.5, (p.getY(i) + 0.95) / 1.9);
  }
  game.bins = new Map();
  game.kitCell = '';
  kitO = new T.Object3D();
}
