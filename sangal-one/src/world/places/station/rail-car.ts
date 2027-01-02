import type { Position } from '../../../shared/geometry';
import type { Stock } from './rolling-stock';
import type { StationSite } from './station-site';
import type { Spot } from './track-grid';

/** Shape of one car: a cab at the head or the tail, a pantograph on the roof */
export interface CarShape {
  width: number;
  height: number;
  hasHead?: boolean;
  hasTail?: boolean;
  hasPantograph?: boolean;
}

const CAB_SLOPE_M = 1.5;
const FLOOR_M = 0.55;
const SIDE_INSET = 0.06;
const ROOF_INSET = 0.6;

interface CarFrame {
  at: (along: number, y: number, out: number) => Position;
  half: number;
  halfWidth: number;
  head: number;
  tail: number;
  top: number;
  height: number;
}

function drawSides(site: StationSite, stock: Stock, car: CarFrame): void {
  const { at, half, halfWidth: wide, head, tail, top, height } = car;
  for (const side of [-1, 1]) {
    site.quad(
      stock.side,
      side > 0
        ? [
            at(-half, FLOOR_M, wide),
            at(half, FLOOR_M, wide),
            at(half - head, top, wide - SIDE_INSET),
            at(-half + tail, top, wide - SIDE_INSET),
          ]
        : [
            at(half, FLOOR_M, -wide),
            at(-half, FLOOR_M, -wide),
            at(-half + tail, top, -wide + SIDE_INSET),
            at(half - head, top, -wide + SIDE_INSET),
          ],
    );
    site.quad(stock.roof, [
      at(-half + tail, top, side * (wide - SIDE_INSET)),
      at(half - head, top, side * (wide - SIDE_INSET)),
      at(half - head - 0.2, height, side * (wide - ROOF_INSET)),
      at(-half + tail + 0.2, height, side * (wide - ROOF_INSET)),
    ]);
  }
  site.quad(stock.roof, [
    at(-half + tail + 0.2, height, wide - ROOF_INSET),
    at(half - head - 0.2, height, wide - ROOF_INSET),
    at(half - head - 0.2, height, -wide + ROOF_INSET),
    at(-half + tail + 0.2, height, -wide + ROOF_INSET),
  ]);
}

function drawEnds(
  site: StationSite,
  stock: Stock,
  car: CarFrame,
  [length, width, turn]: [number, number, number],
): void {
  const { at, half, halfWidth: wide, head, tail, top, height } = car;
  for (const [end, slope] of [
    [1, head],
    [-1, tail],
  ] as const) {
    site.quad(slope ? stock.nose : stock.roof, [
      at(end * half, FLOOR_M, end * wide),
      at(end * half, FLOOR_M, -end * wide),
      at(end * (half - slope), top, -end * (wide - SIDE_INSET)),
      at(end * (half - slope), top, end * (wide - SIDE_INSET)),
    ]);
    site.quad(stock.roof, [
      at(end * (half - slope), top, end * (wide - SIDE_INSET)),
      at(end * (half - slope), top, -end * (wide - SIDE_INSET)),
      at(end * (half - slope - 0.2), height, -end * (wide - ROOF_INSET)),
      at(end * (half - slope - 0.2), height, end * (wide - ROOF_INSET)),
    ]);
    if (!slope)
      site.part('stBox', at(end * (length / 2 - 0.02), 1.9, 0), [0.3, 2.2, width * 0.55], turn, 0x26292b);
    site.part('stBox', at(end * (half - 3.4), 0.45, 0), [3.2, 0.6, width - 0.5], turn, 0x2a2c2e);
  }
}

/** Body of a rail car or bus between two places; a cab slopes back where it leads */
export function drawRailCar(
  site: StationSite,
  stock: Stock,
  [from, to]: [Spot, Spot],
  shape: CarShape,
): void {
  const { width, height, hasHead, hasTail, hasPantograph } = shape;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const turn = Math.atan2(from[1] - to[1], to[0] - from[0]);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const x = (from[0] + to[0]) / 2;
  const z = (from[1] + to[1]) / 2;
  site.addSolid(x, z, turn, [length, width]);
  if (!site.isMine(x, z)) return;
  const ground = site.groundAt(x, z) + 0.1;
  const at = (along: number, y: number, out: number): Position => [
    x + along * cos + out * sin,
    ground + y,
    z - along * sin + out * cos,
  ];
  const car: CarFrame = {
    at,
    half: length / 2 - 0.12,
    halfWidth: width / 2,
    head: hasHead ? (stock.slope ?? CAB_SLOPE_M) : 0,
    tail: hasTail ? (stock.slope ?? CAB_SLOPE_M) : 0,
    top: height - 0.75,
    height,
  };
  drawSides(site, stock, car);
  drawEnds(site, stock, car, [length, width, turn]);
  site.part('stBox', at(0, 0.5, 0), [length * 0.45, 0.5, width - 0.3], turn, 0x3d4144);
  for (const share of [-0.28, 0.05, 0.3])
    site.part(
      'stBox',
      at(share * length, height + 0.12, 0),
      [length * 0.14, 0.3, width * 0.55],
      turn,
      0x7c8183,
    );
  if (hasPantograph) {
    site.rod(at(-1.2, height + 0.1, 0), at(0.6, height + 0.8, 0), 0.07, 0x33383a);
    site.rod(at(0.6, height + 0.8, 0), at(-0.5, 5.3, 0), 0.06, 0x33383a);
    site.rod(at(-0.5, 5.3, -0.8), at(-0.5, 5.3, 0.8), 0.07, 0x33383a);
  }
}
