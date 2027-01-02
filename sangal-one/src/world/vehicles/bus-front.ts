// Front of a bus: the cross section rounded towards the front, windscreen, lights, wipers and mirrors
import type * as T from 'three';
import type { Corner } from './bodywork';
import type { BusPart } from './bus-body';
import { AMBER, DARK, LAMP } from './car-body';

/** Plan of the front from right to left: [share of the width, set back] */
const PLAN = [
  [1, 0],
  [1, 0.36],
  [0.965, 0.17],
  [0.84, 0.05],
  [0.5, 0],
  [-0.5, 0],
  [-0.84, 0.05],
  [-0.965, 0.17],
  [-1, 0.36],
  [-1, 0],
] as const;
const LAST = PLAN.length - 1;

function frontCorner(p: BusPart, i: number, k: number): Corner {
  const { sec, w, nose } = p.style.look;
  const [share, back] = PLAN[k] ?? PLAN[0];
  const [y = 0, inset = 0] = sec[i] ?? [];
  return [share * (w + inset), y, k && k < LAST ? -p.hl + (nose[i] ?? 0) + back : p.start];
}

function bandColor(p: BusPart, y: number, k: number): T.ColorRepresentation {
  const { name, look, colors } = p.style;
  const isEdge = !k || k === LAST - 1;
  if (y < look.low)
    return name === 'post' ? colors.yellow : name === 'man' && y < 0.5 ? colors.grey : colors.white;
  if (name === 'post' && y < 1.05) return colors.red;
  if (y < 2.8) return colors.black;
  return isEdge && y > 2.85 ? colors.white : look.dome;
}

/** A point on the front at height y, between two bands, moved back by `e` */
function onSkin(p: BusPart, y: number, k: number, e: number): Corner {
  const sec = p.style.look.sec;
  const i = sec.findIndex((_band, n) => (sec[n + 1]?.[0] ?? -Infinity) > y);
  const share = (y - (sec[i]?.[0] ?? 0)) / ((sec[i + 1]?.[0] ?? 0) - (sec[i]?.[0] ?? 0));
  const low = frontCorner(p, i, k);
  const high = frontCorner(p, i + 1, k);
  return [low[0] + (high[0] - low[0]) * share, y, low[2] + (high[2] - low[2]) * share - e];
}

function addLights(p: BusPart): void {
  const { b, hl } = p;
  if (p.style.name === 'hess') {
    b.pair(0x2a2d30, [1.02, 0.86, -hl + 0.08], [0.14, 0.14, 0.1]);
    b.pair(LAMP, [1.02, 0.86, -hl + 0.07], [0.09, 0.09, 0.1]);
    b.pair(0x2a2d30, [0.98, 0.68, -hl + 0.07], [0.14, 0.14, 0.1]);
    b.pair(LAMP, [0.98, 0.68, -hl + 0.06], [0.09, 0.09, 0.1]);
    b.pair(0x2a2d30, [0.84, 0.44, -hl + 0.07], [0.2, 0.06, 0.1]);
  } else {
    b.pair(0x2a2d30, [0.97, 0.76, -hl + 0.1], [0.36, 0.2, 0.12]);
    b.pair(LAMP, [0.97, 0.76, -hl + 0.085], [0.28, 0.13, 0.12]);
    b.pair(AMBER, [0.88, 0.44, -hl + 0.07], [0.2, 0.07, 0.1]);
    b.block(0xc9cccd, [0, 0.74, -hl - 0.005], [0.5, 0.05, 0.03]);
  }
}

function addMirrors(p: BusPart): void {
  const { b, hl } = p;
  const w = p.style.look.w;
  b.block(DARK, [0, 0.29, -hl + 0.3], [2, 0.1, 0.4]);
  for (const s of [-0.5, 0.35]) b.block(0x0a0c0d, [s, 1.27, -hl + 0.03], [0.8, 0.025, 0.03], 0);
  if (p.style.name === 'hess') b.pair(0x14181a, [w + 0.1, 2.55, -hl + 0.85], [0.18, 0.26, 0.3]);
  else {
    b.pair(0x14181a, [w + 0.16, 2.1, -hl - 0.02], [0.2, 0.46, 0.16]);
    b.pair(0x14181a, [w + 0.08, 2.42, -hl + 0.06], [0.12, 0.08, 0.3]);
  }
}

export function addFront(p: BusPart): void {
  const { sec } = p.style.look;
  for (let i = 0; i < sec.length - 1; i++)
    for (let k = 0; k < LAST; k++) {
      const color = bandColor(p, sec[i]?.[0] ?? 0, k);
      p.quad(
        frontCorner(p, i, k),
        frontCorner(p, i, k + 1),
        frontCorner(p, i + 1, k + 1),
        frontCorner(p, i + 1, k),
        color,
      );
    }
  const windowTop = p.style.name === 'hess' ? 2.4 : 2.52;
  const skin = (y: number, k: number, e: number) => onSkin(p, y, k, e);
  for (let k = 2; k < 7; k++)
    p.quad(
      skin(1.46, k, 0.01),
      skin(1.46, k + 1, 0.01),
      skin(windowTop, k + 1, 0.01),
      skin(windowTop, k, 0.01),
      0x2c3a42,
    );
  // Red panel below the windscreen
  if (p.style.name !== 'post')
    for (let k = 3; k < 6; k++) {
      const u = k === 3 ? 0.72 : 0.62;
      const e = k === 5 ? 0.72 : 0.62;
      p.quad(
        skin(u, k, 0.016),
        skin(e, k + 1, 0.016),
        skin(1.07, k + 1, 0.016),
        skin(1.07, k, 0.016),
        p.style.colors.red,
      );
    }
  addLights(p);
  addMirrors(p);
}
