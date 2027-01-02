// Shop signs, the advertising column at the road, the annex in the west with the way into the car park
import type { Position } from '../../../shared/geometry';
import type { StadiumTile } from './ground';
import type { Bowl } from './bowl';
import { ANG, Y0, point, type Spot } from './plan';
import { edgePieces, STREET_Y, TERRACE_EDGE, TERRACE_Y } from './terrace-plan';

const PLAIN_UVS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

/** Blue letters before the concrete band of the terrace: piece of the edge and width in metres */
const TERRACE_SIGNS = [
  [5, 9],
  [9, 10],
] as const;

export function drawShopSigns(bowl: Bowl): void {
  const pieces = edgePieces(TERRACE_EDGE);
  for (const [index, width] of TERRACE_SIGNS) {
    const piece = pieces[index];
    if (!piece) continue;
    const { from, to, length, inward } = piece;
    const corner = (side: number, y: number): Position => {
      const share = 0.5 + (side * width) / 2 / length;
      return point(
        from[0] + (to[0] - from[0]) * share - inward[0] * 0.3,
        from[1] + (to[1] - from[1]) * share - inward[1] * 0.3,
        TERRACE_Y + y,
      );
    };
    bowl.quad(bowl.materials.shop, 0xffffff, {
      corners: [corner(-1, -1.3), corner(1, -1.3), corner(1, 0.4), corner(-1, 0.4)],
      uvs: PLAIN_UVS,
    });
  }
}

/** Share of the picture that belongs to the title on top */
const TITLE_SHARE = 150 / 1024;
const PYLON = { x: -5307, z: 1864, width: 3, depth: 0.6, column: 14.5, gap: 0.5, title: 2.9, turn: 0.1 };

export function addPylonSolid(tile: StadiumTile): void {
  tile.trunks.push([PYLON.x, PYLON.z, PYLON.width / 2]);
}

/** Advertising column with the title on a plate of its own above it */
export function drawPylon(bowl: Bowl): void {
  const { x, z, width, depth, column, gap, title, turn } = PYLON;
  const along = [(Math.cos(turn) * width) / 2, (Math.sin(turn) * width) / 2] as const;
  const plates = [
    { foot: STREET_Y, height: column, low: 0, high: 1 - TITLE_SHARE },
    { foot: STREET_Y + column + gap, height: title, low: 1 - TITLE_SHARE, high: 1 },
  ];
  for (const { foot, height, low, high } of plates) {
    bowl.batch.part('part', [x, foot + height / 2, z], [width + 0.1, height, depth], -turn, 0xd7dad8);
    for (const side of [-1, 1]) {
      const out = [-0.35 * side * Math.sin(turn), 0.35 * side * Math.cos(turn)] as const;
      const corner = (end: number, y: number): Position => [
        x + along[0] * side * end + out[0],
        y,
        z + along[1] * side * end + out[1],
      ];
      bowl.quad(bowl.materials.pylon, 0xffffff, {
        corners: [corner(-1, foot), corner(1, foot), corner(1, foot + height), corner(-1, foot + height)],
        uvs: [
          [0, low],
          [1, low],
          [1, high],
          [0, high],
        ],
      });
    }
  }
  for (const end of [-0.5, 0.5])
    bowl.batch.part(
      'part',
      [x + along[0] * end, STREET_Y + column + gap / 2, z + along[1] * end],
      [0.15, gap, 0.15],
      -turn,
      0x8b9194,
    );
}

/** One side of the annex: plinth, shop front, bands of green glass and roof edge */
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
  bowl.quad(clad, 0x86a096, {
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
  bowl.quad(bowl.materials.roofM, 0x7f8556, {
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
  // The way into the car park on the south side of the annex
  bowl.part(point(-120, 14.1, -14.2), [9, 3.6, 0.3], 0x15191b, ANG);
  bowl.part(point(-120, 14.3, -12.1), [9.8, 0.7, 0.5], 0xf0c32c, ANG);
}
