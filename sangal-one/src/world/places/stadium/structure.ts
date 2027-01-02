// Supporting frame on every axis, stairs in the stands, railings, lamps under the roof edge
import type { Position } from '../../../shared/geometry';
import { ColoredFaces } from '../place-kit/colored-faces';
import type { StadiumTile } from './ground';
import { DECK, EDGE, LOGE, MESH, ROOF_I, ROOF_O, SLAB, STEEL, rake, type Bowl } from './bowl';
import { Y0, isGateEdge } from './plan';

const isGateAt = (bowl: Bowl, i: number): boolean => {
  const [u, v, g] = bowl.outer(i);
  return isGateEdge([u, v, g]);
};

const rotOf = (bowl: Bowl, i: number): number => {
  const a = bowl.pt(i, 1, 0);
  const b = bowl.pt(i, 0, 0);
  return Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
};

/** Roof beams and posts in the open gap, columns under the terrace */
function drawFrame(bowl: Bowl, tile: StadiumTile, i: number, isMain: boolean): void {
  if (isMain) {
    bowl.bar(bowl.pt(i, 0.985, 20.9), bowl.pt(i, 1.02, ROOF_O), [0.3, 0.3], 0x5b6266);
    return;
  }
  bowl.bar(bowl.pt(i, 0.735, DECK + 0.1), bowl.pt(i, 1.045, MESH + 0.3), [0.6, 1.3], 0x54595d);
  bowl.bar(bowl.pt(i, 1.03, MESH - 0.3), bowl.pt(i, 1.03, ROOF_O), [0.34, 0.3], 0xa9aeb0);
  bowl.bar(bowl.pt(i, 0.86, 12.6), bowl.pt(i, 0.99, ROOF_O - 0.5), [0.24, 0.28], 0x6a7073);
  const [x, z] = bowl.world(...bowl.uv(i, 1));
  const h = Y0 + SLAB - bowl.tools.groundAt(x, z);
  if (h > 1) {
    bowl.batch.box([x, h / 2, z], [0.62, h, 0.62], 0xaeada6, 0, bowl.tools.shapes.cylinder);
    tile.trunks.push([x, z, 0.32]);
  }
}

/** Stairs in the stands, or the mouth of a stairway */
function drawStairs(bowl: Bowl, i: number): void {
  const { count } = bowl;
  const isGateNear = isGateAt(bowl, i + 1) || isGateAt(bowl, i + count - 1);
  if (i % 2 === 0 || isGateNear) {
    const e = bowl.isMain(i) || bowl.isMain(i + count - 1) ? LOGE - 0.07 : 0.99;
    bowl.bar(bowl.pt(i, 0.01, rake(0.01) + 0.03), bowl.pt(i, e, rake(e) + 0.03), [1.15, 0.16], 0xb9bbb6);
    return;
  }
  const y = rake(0.2) + 0.95;
  const turn = rotOf(bowl, i);
  bowl.batch.part('part', bowl.pt(i, 0.2, y), [2.6, 2.1, 2.9], turn, 0xc3c3bd);
  bowl.batch.part('part', bowl.pt(i, 0.143, y - 0.05), [0.2, 1.75, 2.1], turn, 0x15191b);
  const top = bowl.isMain(i) ? LOGE - 0.07 : 0.99;
  bowl.bar(bowl.pt(i, 0.3, rake(0.3) + 0.03), bowl.pt(i, top, rake(top) + 0.03), [1, 0.16], 0xb9bbb6);
}

export function drawStructure(bowl: Bowl, tile: StadiumTile): void {
  const { count } = bowl;
  for (let i = 0; i < count; i++) {
    const isMain = bowl.isMain(i) && bowl.isMain((i + count - 1) % count);
    const isEdge = isGateAt(bowl, i);
    bowl.bar(bowl.pt(i, 1.03, ROOF_O - 0.3), bowl.pt(i, EDGE + 0.01, ROOF_I - 0.3), [0.32, 0.6], STEEL);
    if (isEdge) continue;
    drawFrame(bowl, tile, i, isMain);
    drawStairs(bowl, i);
  }
  drawLogeSides(bowl);
}

function drawLogeSides(bowl: Bowl): void {
  const { count } = bowl;
  for (let i = 0; i < count; i++) {
    if (bowl.isMain(i) === bowl.isMain((i + count - 1) % count)) continue;
    const a = LOGE - 0.03;
    bowl.quad(bowl.materials.concrete, 0xc9c9c3, {
      corners: [
        bowl.pt(i, a, rake(a) - 3),
        bowl.pt(i, 1, rake(a) - 3),
        bowl.pt(i, 1, ROOF_O),
        bowl.pt(i, a, ROOF_O + 0.4),
      ],
      uvs: [
        [0, 0],
        [3, 0],
        [3, 3],
        [0, 3],
      ],
    });
  }
}

/** Railing of the terrace and the rows of lamps at the edge of the roof */
export function drawRailings(bowl: Bowl, lamps: ColoredFaces): void {
  for (let i = 0; i < bowl.count; i++) {
    if (bowl.plan.gateAt.has(i)) continue;
    const n = Math.max(2, Math.round((bowl.alongInner(i + 1) - bowl.alongInner(i)) / 1.7));
    const a = bowl.pt(i, EDGE + 0.035, ROOF_I - 0.32);
    const b = bowl.pt(i + 1, EDGE + 0.035, ROOF_I - 0.32);
    const a2 = bowl.pt(i, EDGE + 0.012, ROOF_I - 0.14);
    const b2 = bowl.pt(i + 1, EDGE + 0.012, ROOF_I - 0.14);
    if (!bowl.isMain(i))
      bowl.bar(bowl.pt(i, 1.05, DECK + 1.35), bowl.pt(i + 1, 1.05, DECK + 1.35), [0.07, 0.07], 0xb9bfc1);
    if (i % 3 !== 2)
      for (let j = 0; j < n; j++) {
        const between = (p: Position, q: Position, f: number): Position => [
          p[0] + (q[0] - p[0]) * f,
          p[1] + (q[1] - p[1]) * f,
          p[2] + (q[2] - p[2]) * f,
        ];
        const f = (j + 0.25) / n;
        const g = (j + 0.75) / n;
        lamps.quad(bowl.materials.lamp, 0xffffff, [
          between(a, b, f),
          between(a, b, g),
          between(a2, b2, g),
          between(a2, b2, f),
        ]);
      }
  }
}
