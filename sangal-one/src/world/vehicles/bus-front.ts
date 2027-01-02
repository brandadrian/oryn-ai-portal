// Front of a bus: the cross section rounded towards the front, windscreen, lights, wipers and mirrors
import type * as THREE from 'three';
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

function frontCorner(part: BusPart, i: number, step: number): Corner {
  const { sec, w: width, nose } = part.style.look;
  const [share, back] = PLAN[step] ?? PLAN[0];
  const [y = 0, inset = 0] = sec[i] ?? [];
  return [share * (width + inset), y, step && step < LAST ? -part.hl + (nose[i] ?? 0) + back : part.start];
}

function bandColor(part: BusPart, y: number, step: number): THREE.ColorRepresentation {
  const { name, look, colors } = part.style;
  const isEdge = !step || step === LAST - 1;
  if (y < look.low)
    return name === 'post' ? colors.yellow : name === 'man' && y < 0.5 ? colors.grey : colors.white;
  if (name === 'post' && y < 1.05) return colors.red;
  if (y < 2.8) return colors.black;
  return isEdge && y > 2.85 ? colors.white : look.dome;
}

/** A point on the front at height y, between two bands, moved back by `e` */
function onSkin(part: BusPart, y: number, step: number, entry: number): Corner {
  const sec = part.style.look.sec;
  const i = sec.findIndex((_band, count) => (sec[count + 1]?.[0] ?? -Infinity) > y);
  const share = (y - (sec[i]?.[0] ?? 0)) / ((sec[i + 1]?.[0] ?? 0) - (sec[i]?.[0] ?? 0));
  const low = frontCorner(part, i, step);
  const high = frontCorner(part, i + 1, step);
  return [low[0] + (high[0] - low[0]) * share, y, low[2] + (high[2] - low[2]) * share - entry];
}

function addLights(part: BusPart): void {
  const { b: other, hl } = part;
  if (part.style.name === 'hess') {
    other.pair(0x2a2d30, [1.02, 0.86, -hl + 0.08], [0.14, 0.14, 0.1]);
    other.pair(LAMP, [1.02, 0.86, -hl + 0.07], [0.09, 0.09, 0.1]);
    other.pair(0x2a2d30, [0.98, 0.68, -hl + 0.07], [0.14, 0.14, 0.1]);
    other.pair(LAMP, [0.98, 0.68, -hl + 0.06], [0.09, 0.09, 0.1]);
    other.pair(0x2a2d30, [0.84, 0.44, -hl + 0.07], [0.2, 0.06, 0.1]);
  } else {
    other.pair(0x2a2d30, [0.97, 0.76, -hl + 0.1], [0.36, 0.2, 0.12]);
    other.pair(LAMP, [0.97, 0.76, -hl + 0.085], [0.28, 0.13, 0.12]);
    other.pair(AMBER, [0.88, 0.44, -hl + 0.07], [0.2, 0.07, 0.1]);
    other.block(0xc9cccd, [0, 0.74, -hl - 0.005], [0.5, 0.05, 0.03]);
  }
}

function addMirrors(part: BusPart): void {
  const { b: other, hl } = part;
  const width = part.style.look.w;
  other.block(DARK, [0, 0.29, -hl + 0.3], [2, 0.1, 0.4]);
  for (const side of [-0.5, 0.35]) other.block(0x0a0c0d, [side, 1.27, -hl + 0.03], [0.8, 0.025, 0.03], 0);
  if (part.style.name === 'hess') other.pair(0x14181a, [width + 0.1, 2.55, -hl + 0.85], [0.18, 0.26, 0.3]);
  else {
    other.pair(0x14181a, [width + 0.16, 2.1, -hl - 0.02], [0.2, 0.46, 0.16]);
    other.pair(0x14181a, [width + 0.08, 2.42, -hl + 0.06], [0.12, 0.08, 0.3]);
  }
}

export function addFront(part: BusPart): void {
  const { sec } = part.style.look;
  for (let i = 0; i < sec.length - 1; i++)
    for (let step = 0; step < LAST; step++) {
      const color = bandColor(part, sec[i]?.[0] ?? 0, step);
      part.quad(
        frontCorner(part, i, step),
        frontCorner(part, i, step + 1),
        frontCorner(part, i + 1, step + 1),
        frontCorner(part, i + 1, step),
        color,
      );
    }
  const windowTop = part.style.name === 'hess' ? 2.4 : 2.52;
  const skin = (y: number, step: number, entry: number) => onSkin(part, y, step, entry);
  for (let stepK = 2; stepK < 7; stepK++)
    part.quad(
      skin(1.46, stepK, 0.01),
      skin(1.46, stepK + 1, 0.01),
      skin(windowTop, stepK + 1, 0.01),
      skin(windowTop, stepK, 0.01),
      0x2c3a42,
    );
  // Red panel below the windscreen
  if (part.style.name !== 'post')
    for (let step2 = 3; step2 < 6; step2++) {
      const across = step2 === 3 ? 0.72 : 0.62;
      const entryE = step2 === 5 ? 0.72 : 0.62;
      part.quad(
        skin(across, step2, 0.016),
        skin(entryE, step2 + 1, 0.016),
        skin(1.07, step2 + 1, 0.016),
        skin(1.07, step2, 0.016),
        part.style.colors.red,
      );
    }
  addLights(part);
  addMirrors(part);
}
