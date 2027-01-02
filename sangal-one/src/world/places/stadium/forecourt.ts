// Shop signs, the advertising column at the road, the annex in the west with the way into the car park
import type { Position } from '../../../shared/geometry';
import type { StadiumTile } from './ground';
import type { Bowl } from './bowl';
import { ANG, Y0, point, type Spot } from './plan';

const PLAIN_UVS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

export function drawShopSigns(bowl: Bowl): void {
  for (const [u, w] of [
    [-52, 9],
    [14, 10],
  ] as const) {
    const i = bowl.plan.outline.findIndex((p, k) => p[1] > 40 && p[0] >= u && bowl.outer(k + 1)[0] < u);
    const a = bowl.uv(i, 1.065);
    const b = bowl.uv(i + 1, 1.065);
    const d: Spot = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(...d);
    const e: Spot = [d[0] / l, d[1] / l];
    const m: Spot = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const corner = (sign: number, y: number): Position =>
      point(m[0] + (sign * (e[0] * -w)) / 2, m[1] + (sign * (e[1] * -w)) / 2, Y0 + y);
    if (i >= 0)
      bowl.quad(bowl.materials.shop, 0xffffff, {
        corners: [corner(-1, 4.2), corner(1, 4.2), corner(1, 5.5), corner(-1, 5.5)],
        uvs: PLAIN_UVS,
      });
  }
}

export function drawPylon(bowl: Bowl, tile: StadiumTile): void {
  const x = -5337;
  const z = 1873;
  const g = -17.3;
  const w = 1.5;
  const e = [Math.cos(0.1) * w, Math.sin(0.1) * w] as const;
  const h = 17;
  for (const s of [-1, 1]) {
    const d = [-0.35 * s * Math.sin(0.1), 0.35 * s * Math.cos(0.1)] as const;
    bowl.quad(bowl.materials.pylon, 0xffffff, {
      corners: [
        [x - e[0] * s + d[0], g, z - e[1] * s + d[1]],
        [x + e[0] * s + d[0], g, z + e[1] * s + d[1]],
        [x + e[0] * s + d[0], g + h, z + e[1] * s + d[1]],
        [x - e[0] * s + d[0], g + h, z - e[1] * s + d[1]],
      ],
    });
  }
  bowl.batch.part('part', [x, g + h / 2, z], [3.1, h + 0.1, 0.6], -0.1, 0xd7dad8);
  tile.trunks.push([x, z, 1.5]);
}

/** One side of the annex: plinth, shop front, grey-blue sheet and roof edge */
function drawAnnexSide(bowl: Bowl, [a, b]: Spot, [c, d]: Spot, top: number): void {
  const { concrete, glass, clad, roofM } = bowl.materials;
  const l = Math.hypot(c - a, d - b);
  const n = Math.max(1, Math.round(l / 5));
  const h = (top - Y0 - 4.6) / 4;
  const band = (y0: number, y1: number): readonly [Position, Position, Position, Position] => [
    point(a, b, y0),
    point(c, d, y0),
    point(c, d, y1),
    point(a, b, y1),
  ];
  bowl.quad(concrete, 0x9a9a94, { corners: band(-22, Y0 + 0.3) });
  bowl.quad(glass, 0xffffff, {
    corners: band(Y0 + 0.3, Y0 + 4.6),
    uvs: [
      [0, 0],
      [n, 0],
      [n, 1],
      [0, 1],
    ],
  });
  bowl.quad(clad, 0x9db3b0, {
    corners: band(Y0 + 4.6, top),
    uvs: [
      [0, 0],
      [l / 4, 0],
      [l / 4, h],
      [0, h],
    ],
  });
  bowl.quad(roofM, 0x3f474b, { corners: band(top, top + 0.7) });
}

/** Box office, fan shop and ramp to the car park */
function drawAnnex(bowl: Bowl, [ua, ub]: Spot, [va, vb]: Spot, top: number): void {
  const corners: Spot[] = [
    [ua, va],
    [ub, va],
    [ub, vb],
    [ua, vb],
  ];
  corners.forEach((from, i) => {
    drawAnnexSide(bowl, from, corners[(i + 1) % 4] ?? from, top);
  });
  bowl.quad(bowl.materials.roofM, 0x9a9fa2, {
    corners: [point(ua, va, top), point(ub, va, top), point(ub, vb, top), point(ua, vb, top)],
    uvs: [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ],
  });
}

export function drawAnnexes(bowl: Bowl): void {
  drawAnnex(bowl, [-140, -99], [-61, 14], 7.02);
  drawAnnex(bowl, [-99, -86], [-58, 14], 4);
  // The way into the car park on the south side of the annex
  bowl.part(point(-120, 14.1, -14.2), [9, 3.6, 0.3], 0x15191b, ANG);
  bowl.part(point(-120, 14.3, -12.1), [9.8, 0.7, 0.5], 0xf0c32c, ANG);
}
