// SANGAL ONE · Gemeinsame Bauteile, former names for world/building-kit/common-shapes.ts
import { createClockFace, createCommonShapes } from '../../world/building-kit/common-shapes';
import { cube, mat, picture, tri } from './renderer.js';

export let shapes, produce, slat, leafGeo, ball, cone, clock;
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
  shapes = createCommonShapes(cube);
  ({ cylinder: slat, leaf: leafGeo, ball, cone } = shapes);
  clock = createClockFace();
}
