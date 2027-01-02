// Shop signs, the advertising column at the road, the annex in the west with the way into the car park
import type { Position } from '../../../shared/geometry';
import { addOutline, type StadiumTile } from './ground';
import { ANNEX, ANNEX_FLOOR_Y, annexColumns } from './annex-plan';
import type { Bowl } from './bowl';
import { Y0, point, toWorld, type Spot } from './plan';
import { TITLE_SHARE } from './pylon-picture';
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

/** One side of the annex: shop front, bands of green glass and roof edge */
function drawAnnexSide(bowl: Bowl, [first2, second2]: Spot, [third, fourth3]: Spot, top: number): void {
  const { glass, clad, roofM } = bowl.materials;
  const length2 = Math.hypot(third - first2, fourth3 - second2);
  const count = Math.max(1, Math.round(length2 / 5));
  const rise2 = (top - Y0 - 4.6) / 4;
  const band = (y0: number, y1: number): readonly [Position, Position, Position, Position] => [
    point(first2, second2, y0),
    point(third, fourth3, y0),
    point(third, fourth3, y1),
    point(first2, second2, y1),
  ];
  bowl.quad(roofM, 0x3f474b, { corners: band(ANNEX.underside, Y0 + 0.3) });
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

/** The building in the west stands on slim round columns above an open floor of asphalt. */
function drawAnnex(bowl: Bowl, top: number): void {
  const { west, east, north, south, underside } = ANNEX;
  const corners: Spot[] = [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ];
  corners.forEach((from, i) => {
    drawAnnexSide(bowl, from, corners[(i + 1) % 4] ?? from, top);
  });
  const levelAt = (y: number): [Position, Position, Position, Position] =>
    corners.map(([along, across]) => point(along, across, y)) as [Position, Position, Position, Position];
  const uvs = [
    [0, 0],
    [4, 0],
    [4, 4],
    [0, 4],
  ] as const;
  bowl.quad(bowl.materials.roofM, 0x7f8556, { corners: levelAt(top), uvs });
  bowl.quad(bowl.materials.clad, 0x8d9294, { corners: levelAt(underside), uvs });
  const foot = ANNEX_FLOOR_Y - 0.5;
  for (const at of annexColumns()) bowl.column(at, [foot, underside], ANNEX.columnM);
  drawBackWall(bowl, foot);
}

/** Concrete wall that holds up the terrace beside the stadium, with the terrace as far as the stands */
function drawBackWall(bowl: Bowl, foot: number): void {
  const { concrete } = bowl.materials;
  const { wall, north, courtEast, courtSouth } = ANNEX;
  const face = (from: Spot, to: Spot): void => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    bowl.quad(concrete, 0xa39d90, {
      corners: [point(...from, foot), point(...to, foot), point(...to, TERRACE_Y), point(...from, TERRACE_Y)],
      uvs: [
        [0, 0],
        [length / 4, 0],
        [length / 4, 1.5],
        [0, 1.5],
      ],
    });
  };
  face([wall, north], [wall, courtSouth]);
  face([wall, courtSouth], [courtEast, courtSouth]);
  bowl.quad(concrete, 0x98958d, {
    corners: [
      point(wall, north, TERRACE_Y),
      point(courtEast, north, TERRACE_Y),
      point(courtEast, courtSouth, TERRACE_Y),
      point(wall, courtSouth, TERRACE_Y),
    ],
    uvs: [
      [0, 0],
      [3, 0],
      [3, 12],
      [0, 12],
    ],
  });
}

/** Columns and the wall behind them */
export function addAnnexSolids(tile: StadiumTile): void {
  for (const at of annexColumns()) tile.trunks.push([...toWorld(...at), ANNEX.columnM / 2]);
  const { wall, east, north, courtSouth } = ANNEX;
  // As far as the front above, which nobody on the terrace may walk through
  const [near, far] = [wall - 0.2, east];
  addOutline(
    tile,
    [
      [near, north],
      [far, north],
      [far, courtSouth],
      [near, courtSouth],
    ].flatMap(([along = 0, across = 0]) => toWorld(along, across)),
  );
}

export function drawAnnexes(bowl: Bowl): void {
  drawAnnex(bowl, 7.02);
}
