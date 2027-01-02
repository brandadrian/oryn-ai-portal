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
  for (const [along, deep] of [
    [-52, 9],
    [14, 10],
  ] as const) {
    const i = bowl.plan.outline.findIndex(
      (point2, step) => point2[1] > 40 && point2[0] >= along && bowl.outer(step + 1)[0] < along,
    );
    const first = bowl.uv(i, 1.065);
    const second = bowl.uv(i + 1, 1.065);
    const fourth: Spot = [second[0] - first[0], second[1] - first[1]];
    const length = Math.hypot(...fourth);
    const eave: Spot = [fourth[0] / length, fourth[1] / length];
    const material: Spot = [(first[0] + second[0]) / 2, (first[1] + second[1]) / 2];
    const corner = (sign: number, y: number): Position =>
      point(
        material[0] + (sign * (eave[0] * -deep)) / 2,
        material[1] + (sign * (eave[1] * -deep)) / 2,
        Y0 + y,
      );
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
  const base = -17.3;
  const deep2 = 1.5;
  const eave2 = [Math.cos(0.1) * deep2, Math.sin(0.1) * deep2] as const;
  const rise = 17;
  for (const sign2 of [-1, 1]) {
    const fourth2 = [-0.35 * sign2 * Math.sin(0.1), 0.35 * sign2 * Math.cos(0.1)] as const;
    bowl.quad(bowl.materials.pylon, 0xffffff, {
      corners: [
        [x - eave2[0] * sign2 + fourth2[0], base, z - eave2[1] * sign2 + fourth2[1]],
        [x + eave2[0] * sign2 + fourth2[0], base, z + eave2[1] * sign2 + fourth2[1]],
        [x + eave2[0] * sign2 + fourth2[0], base + rise, z + eave2[1] * sign2 + fourth2[1]],
        [x - eave2[0] * sign2 + fourth2[0], base + rise, z - eave2[1] * sign2 + fourth2[1]],
      ],
    });
  }
  bowl.batch.part('part', [x, base + rise / 2, z], [3.1, rise + 0.1, 0.6], -0.1, 0xd7dad8);
  tile.trunks.push([x, z, 1.5]);
}

/** One side of the annex: plinth, shop front, grey-blue sheet and roof edge */
function drawAnnexSide(bowl: Bowl, [first2, second2]: Spot, [third, fourth3]: Spot, top: number): void {
  const { concrete, glass, clad, roofM } = bowl.materials;
  const length2 = Math.hypot(third - first2, fourth3 - second2);
  const count = Math.max(1, Math.round(length2 / 5));
  const rise2 = (top - Y0 - 4.6) / 4;
  const band = (y0: number, y1: number): readonly [Position, Position, Position, Position] => [
    point(first2, second2, y0),
    point(third, fourth3, y0),
    point(third, fourth3, y1),
    point(first2, second2, y1),
  ];
  bowl.quad(concrete, 0x9a9a94, { corners: band(-22, Y0 + 0.3) });
  bowl.quad(glass, 0xffffff, {
    corners: band(Y0 + 0.3, Y0 + 4.6),
    uvs: [
      [0, 0],
      [count, 0],
      [count, 1],
      [0, 1],
    ],
  });
  bowl.quad(clad, 0x9db3b0, {
    corners: band(Y0 + 4.6, top),
    uvs: [
      [0, 0],
      [length2 / 4, 0],
      [length2 / 4, rise2],
      [0, rise2],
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
