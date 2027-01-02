import { removeFountain } from '../surveyed-houses';
import { drawShrub } from './garden';
import type { GrabenWork } from './work';

const TOWER = { x: -232.8, z: -21.8 };
const GREY = 0x565e62;
const POSTS = [
  [-0.42, -0.42],
  [0.42, -0.42],
  [-0.42, 0.42],
  [0.42, 0.42],
] as const;

/** Roman Signer's water tower with its jet and wet grate */
function drawWaterTower(work: GrabenWork): void {
  const { batch, tools } = work.site;
  removeFountain(tools.survey, -232.8, -21, 2);
  const { x, z } = TOWER;
  const y = tools.groundAt(x, z);
  const beam = (place: [number, number, number], size: [number, number, number]): void => {
    batch.part('part', place, size, [0, 0], GREY);
  };
  for (const [postX, postZ] of POSTS) beam([x + postX, y + 3.1, z + postZ + 0.05], [0.1, 6.3, 0.1]);
  for (const height of [1.6, 3.3, 5])
    for (const side of [-0.42, 0.42]) {
      beam([x, y + height, z + side + 0.025], [0.84, 0.06, 0.05]);
      beam([x + side, y + height, z + 0.42], [0.05, 0.06, 0.84]);
    }
  beam([x, y + 6.25, z + 0.55], [1.1, 0.1, 1.1]);
  batch.box([x, 6.95, z], [0.9, 1.25, 0.9], 0xc4231f, 0, work.shapes.rod);
  for (const height of [6.38, 6.75, 7.15, 7.52])
    batch.box([x, height, z], [0.95, 0.06, 0.95], 0xa81c19, 0, work.shapes.rod);
  batch.box([x + 0.1, 3.1, z + 0.1], [0.035, 6.2, 0.035], 0xcfe4ec, 0, work.shapes.thin);
  batch.box([x - 0.06, 3.1, z + 0.03], [0.02, 6.2, 0.02], 0xdcebf1, 0, work.shapes.thin);
  batch.box([x, 0.03, z], [2.4, 0.06, 2.4], 0x6f7375, 0, tools.shapes.cylinder);
  batch.box([x, 0.05, z], [2, 0.05, 2], 0x3a4346, 0, tools.shapes.cylinder);
  tools.addObstacle({ x, z }, 0.75);
}

const flowersOf = (kind: number): readonly number[] | undefined => {
  if (kind === 1) return [0x7a5f8a, 0x5a7a3c, 0x8f6f9a];
  return kind === 3 ? [0xb9a24a, 0x5a7a3c, 0x6b8a45] : undefined;
};

/** Lawn with a border of perennials */
function drawFlowerBed(work: GrabenWork): void {
  const { batch, tools } = work.site;
  const bed = work.content.flowerBed;
  batch.area(tools.surfaces.grass, bed, 0.02);
  bed.forEach(([x, z], i) => {
    const [endX, endZ] = bed[(i + 1) % bed.length] ?? [x, z];
    if (i === 2 || i === 4) return;
    const length = Math.hypot(endX - x, endZ - z);
    for (let along = 0.8; along < length; along += 1.25) {
      const share = along / length;
      const kind = ((along * 13) | 0) % 5;
      drawShrub(
        work,
        [x + (endX - x) * share, z + (endZ - z) * share],
        0.5 + 0.12 * kind,
        1.15,
        flowersOf(kind),
      );
    }
  });
}

/** Wooden bench with iron sides, `turn` gives the direction it faces */
function drawBench(work: GrabenWork, [x, z, turn]: readonly [number, number, number]): void {
  const { batch, tools } = work.site;
  const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
  const slat = (
    [along, up, out]: [number, number, number],
    size: [number, number, number],
    color: number,
  ): void => {
    batch.box([x + along * cosine + out * sine, up, z - along * sine + out * cosine], size, color, turn);
  };
  for (const offset of [-0.15, 0, 0.15]) slat([0, 0.45, offset], [1.8, 0.05, 0.13], 0x6b4b33);
  for (const offset of [0.62, 0.78]) slat([0, offset, -0.27], [1.8, 0.12, 0.04], 0x6b4b33);
  for (const side of [-0.75, 0.75]) {
    slat([side, 0.22, 0], [0.06, 0.44, 0.4], 0x2c3133);
    slat([side, 0.6, -0.25], [0.05, 0.5, 0.05], 0x2c3133);
  }
  tools.addObstacle({ x: x + 0.45 * cosine, z: z - 0.45 * sine }, 0.3);
  tools.addObstacle({ x: x - 0.45 * cosine, z: z + 0.45 * sine }, 0.3);
}

/** Pärkli: water tower, perennials and benches */
export function drawPark(work: GrabenWork): void {
  drawWaterTower(work);
  drawFlowerBed(work);
  for (const bench of work.content.benches) drawBench(work, bench);
}
