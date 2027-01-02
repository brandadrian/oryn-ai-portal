import { beside, type Sample } from './gorge-course';
import { drawRock, rockColor, type Gorge } from './rocks';

/** One piece of the stream between two samples; `index` moves the picture of the foam */
export interface Reach {
  from: Sample;
  to: Sample;
  index: number;
  width: number;
}

/** Boulders beside the water */
function drawBoulders(
  gorge: Gorge,
  { to, width }: Reach,
  { chance, near, spread, lift, size, bigger, under }: Bank,
): void {
  const { random, height } = gorge;
  for (const side of [-1, 1])
    if (random() < chance) {
      const out = side * (width + near + random() * spread);
      const x = to.x + to.nx * out;
      const z = to.z + to.nz * out;
      const y = Math.max(height(x, z), to.y - under) + lift;
      const extent = size + random() * bigger;
      drawRock(gorge, [x, y, z], extent, rockColor(gorge));
    }
}

interface Bank {
  chance: number;
  near: number;
  spread: number;
  lift: number;
  size: number;
  bigger: number;
  under: number;
}

const BESIDE_FALL: Bank = { chance: 0.8, near: 0.4, spread: 1.3, lift: 0.1, size: 1, bigger: 1.5, under: 0 };
const BESIDE_POOL: Bank = {
  chance: 0.62,
  near: 0.1,
  spread: 0.7,
  lift: 0.05,
  size: 0.4,
  bigger: 0.8,
  under: 0.1,
};

/** Steep: dark water with two white strands that run, returns the new level */
export function drawFall(gorge: Gorge, reach: Reach): number {
  const { from: from, to: to, index, width: half } = reach;
  const { batch, materials } = gorge.site;
  const drop = from.y - to.y;
  const run = index / 2.4;
  const wobble = 0.35 * Math.sin(index * 1.7);
  const strand = half * (0.75 + 0.25 * Math.sin(index * 2.3));
  const ya = Math.max(from.y, from.top - 0.1) + 0.1;
  const yb = Math.max(to.y, to.top - 0.1) + 0.1;
  batch.quad(
    materials.brook,
    [
      beside(from, -half, ya - 0.1),
      beside(from, half, ya - 0.1),
      beside(to, half, yb - 0.1),
      beside(to, -half, yb - 0.1),
    ],
    1,
    0.5,
  );
  for (const [shift, share] of [
    [wobble, 1],
    [-wobble * 1.4, 0.55],
  ] as const) {
    const nearLeft = beside(from, shift - strand * share, ya + 0.06);
    const nearRight = beside(from, shift + strand * share, ya + 0.06);
    const farRight = beside(to, shift + strand * share, yb + 0.06);
    const farLeft = beside(to, shift - strand * share, yb + 0.06);
    const slant = Math.hypot(1, drop) / 3.2;
    batch.triangle(
      materials.foam,
      [farLeft, farRight, nearRight],
      [0, -run * 1.6 - slant, 1, -run * 1.6 - slant, 1, -run * 1.6],
    );
    batch.triangle(
      materials.foam,
      [farLeft, nearRight, nearLeft],
      [0, -run * 1.6 - slant, 1, -run * 1.6, 0, -run * 1.6],
    );
  }
  drawBoulders(gorge, reach, BESIDE_FALL);
  return to.y;
}

/** A step: water falls over a sill of blocks */
function drawSill(gorge: Gorge, { from: from, to: to, width: half }: Reach, level: number): void {
  const { batch, materials } = gorge.site;
  const { random } = gorge;
  batch.quad(
    materials.foam,
    [
      beside(to, -half * 0.8, to.y - 0.02),
      beside(to, half * 0.8, to.y - 0.02),
      beside(from, half * 0.7, level + 0.05),
      beside(from, -half * 0.7, level + 0.05),
    ],
    1,
    0.3,
  );
  const beyond = { x: to.x * 2 - from.x, z: to.z * 2 - from.z, nx: to.nx, nz: to.nz };
  batch.quad(
    materials.foam,
    [
      beside(to, -half * 0.7, to.y + 0.04),
      beside(to, half * 0.7, to.y + 0.04),
      beside(beyond, half * 0.5, to.y + 0.04),
      beside(beyond, -half * 0.5, to.y + 0.04),
    ],
    1,
    0.15,
  );
  for (let share = -2; share <= 2; share++) {
    const x = from.x + from.nx * share * 0.62;
    const z = from.z + from.nz * share * 0.62;
    const size = 0.6 + random() * 0.25;
    drawRock(gorge, [x, level - 0.32, z], size, rockColor(gorge, 3));
  }
}

/** Calm pool, or a step where the level has fallen, returns the new level */
export function drawPool(gorge: Gorge, reach: Reach, level: number): number {
  const { from: from, to: to, width: half } = reach;
  const { batch, materials } = gorge.site;
  let next = level;
  if (level - to.y > 0.42) {
    drawSill(gorge, reach, level);
    next = to.y;
  } else
    batch.quad(
      materials.brook,
      [
        beside(from, -half, level),
        beside(from, half, level),
        beside(to, half, level),
        beside(to, -half, level),
      ],
      1,
      0.42,
    );
  drawBoulders(gorge, reach, BESIDE_POOL);
  return next;
}
