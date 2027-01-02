// SANGAL ONE · Gemeinsame Bauteile: Mauerschatten, Blumen, Bildausschnitte, Storen
// Weicher Schatten am Fuss der Mauer
import * as T from 'three';
import { PI, box, cos, cube, mat, pick, picture, rand, sin, tex, tri } from './renderer.js';

export let produce, slat, leafGeo, ball, cone, clock;
export function floral(X, Z, y, a, len, d = 0.15) {
  function part(i, h, f, w, H, D, col, geo = cube) {
    box(X + i * cos(a) + f * sin(a), y + h, Z - i * sin(a) + f * cos(a), w, H, D, col, a, geo);
  }
  part(0, 0, d, len, 0.18, 0.24, 0x88513a);
  for (let j = 0; j < len * 7; j++) {
    let p = (rand() - 0.5) * len;
    part(p, 0.12, d + 0.06, 0.33, 0.3, 0.34, pick([0x35491c, 0x536d28, 0x587632]), leafGeo);
    part(
      p,
      0.06 + rand() * 0.22,
      d + 0.19,
      0.14,
      0.13,
      0.14,
      pick([0xe74457, 0xa51c28, 0xfaa4a5, 0xf9eedb]),
      leafGeo,
    );
  }
}
export function patch(m, pt, cell, cols, rows, lo, hi, bot, top, offset = 0, rev = false, pad = 0.005) {
  let l = (cell % cols) / cols + pad,
    r = ((cell % cols) + 1) / cols - pad,
    t = 1 - Math.floor(cell / cols) / rows - pad,
    b = t - 1 / rows + pad * 2;
  if (rev) [l, r] = [r, l];
  let A = pt(lo, bot, offset),
    B = pt(hi, bot, offset),
    D = pt(lo, top, offset),
    C = pt(hi, top, offset);
  tri(m, A, B, C, [l, b, r, b, r, t]);
  tri(m, A, C, D, [l, b, r, t, l, t]);
}
export const covers = new Map();
export function awning(c) {
  if (!covers.has(c)) covers.set(c, mat(null, c));
  return covers.get(c);
}
export const blocks = [];
export const roads = [];
export const paths = [];
export const trim = 0xc4b59e;
export function setup() {
  produce = mat(picture('produce'));
  slat = new T.CylinderGeometry(0.5, 0.5, 1, 10);
  leafGeo = new T.IcosahedronGeometry(0.5, 0);
  ball = new T.SphereGeometry(0.5, 12, 8);
  cone = new T.CylinderGeometry(0.03, 0.5, 1, 8);
  clock = mat(
    tex(256, 256, (g, f) => {
      g.translate(128, 128);
      g.fillStyle = '#322d27';
      g.beginPath();
      g.arc(0, 0, 128, 0, 7);
      g.fill();
      for (let j = 0; j < 12; j++) {
        g.rotate(PI / 6);
        f(-5, -123, 10, 31, '#ffe790');
      }
      g.rotate(0.9);
      f(-4, -97, 8, 103, '#fff');
      g.rotate(-2);
      f(-5, -65, 10, 70, '#fff');
    }),
  );
}
