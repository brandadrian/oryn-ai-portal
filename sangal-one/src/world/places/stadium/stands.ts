// The stands, the gates, the roof and the outer wall, side by side around the oval
import { CO, SI, HA, TUN, Y0, ANG, point, type Gate } from './plan';
import {
  CONCRETE_LIGHT,
  DECK,
  EDGE,
  GAP,
  GREEN,
  LOGE,
  MESH,
  ROOF_I,
  ROOF_O,
  SLAB,
  STEEL,
  rake,
  type Bowl,
} from './bowl';
import type { Uv } from '../place-kit/colored-faces';

const SEAT = 30;

interface Side {
  i: number;
  isSouth: boolean;
  isEnd: boolean;
  isMain: boolean;
}

/** Rows of seats between two shares of the way up, with writing on the south side and the ends */
function drawSeats(bowl: Bowl, { i, isSouth, isEnd }: Side, [t0, t1]: readonly [number, number]): void {
  const { materials } = bowl;
  const step = i + 1;
  const y0 = rake(t0);
  const y1 = rake(t1);
  const corners = [
    bowl.pt(i, t0, y0),
    bowl.pt(step, t0, y0),
    bowl.pt(step, t1, y1),
    bowl.pt(i, t1, y1),
  ] as const;
  if (isSouth || isEnd) {
    const picture = (j: number, tile: number): Uv => {
      const [first, second] = bowl.uv(j, tile);
      return [isSouth ? -first / 100 + 0.5 : (second * Math.sign(first)) / 100 + 0.5, tile];
    };
    bowl.quad(isSouth ? materials.south : materials.ends, 0xffffff, {
      corners,
      uvs: [picture(i, t0), picture(step, t0), picture(step, t1), picture(i, t1)],
    });
  } else
    bowl.quad(materials.seats, 0xffffff, {
      corners,
      uvs: [
        [bowl.sx(i, t0) / 8, (t0 * SEAT) / 12.8],
        [bowl.sx(step, t0) / 8, (t0 * SEAT) / 12.8],
        [bowl.sx(step, t1) / 8, (t1 * SEAT) / 12.8],
        [bowl.sx(i, t1) / 8, (t1 * SEAT) / 12.8],
      ],
    });
}

/** Boxes on three glazed floors with light parapets */
function drawLoges(bowl: Bowl, i: number): void {
  const { concrete, glass } = bowl.materials;
  const y = rake(LOGE - 0.06);
  bowl.band(concrete, 0xb5b5af, i, { t: [LOGE - 0.06, LOGE], y: [y, y] });
  for (let floor = 0; floor < 3; floor++) {
    const first2 = y + floor * 3.5;
    bowl.wall(glass, 0xffffff, [i, LOGE + 0.05], [first2, first2 + 3.5], [3, 3.5]);
    bowl.band(concrete, 0xd8d8d2, i, { t: [LOGE - 0.03, LOGE + 0.05], y: [first2 + 3.1, first2 + 3.1] });
    bowl.wall(concrete, floor === 2 ? GREEN : 0xe2e2dc, [i, LOGE - 0.03], [first2 + 3.1, first2 + 4.1]);
    bowl.band(concrete, 0xb9b9b3, i, { t: [LOGE - 0.03, LOGE + 0.05], y: [first2 + 3.5, first2 + 3.5] });
  }
  bowl.wall(concrete, STEEL, [i, LOGE + 0.02], [y + 10.5, ROOF_O + 0.6]);
}

function drawRank(bowl: Bowl, side: Side): void {
  const { concrete, boards } = bowl.materials;
  const { i, isMain } = side;
  drawSeats(bowl, side, [0, isMain ? LOGE - 0.06 : 1]);
  bowl.wall(boards, 0xffffff, [i, 0], [0, 1.1], [24, 1.1]);
  if (isMain) drawLoges(bowl, i);
  else bowl.wall(concrete, 0xb9b9b4, [i, 1], [rake(1), rake(1) + 1]);
}

const TUNNEL_UVS = [
  [0, 0],
  [6, 0],
  [6, 1],
  [0, 1],
] as const;

/** Floor, walls and ceiling of the way in under the stands */
function drawTunnel(bowl: Bowl, gate: Gate): void {
  const { concrete } = bowl.materials;
  const ux = (first3: number): number => gate.s * (HA + (gate.u + 0.9 - HA) * first3);
  bowl.quad(concrete, 0x9b9b96, {
    corners: [
      point(ux(0), gate.a, Y0 + 0.03),
      point(ux(1), gate.a, Y0 + 0.03),
      point(ux(1), gate.b, Y0 + 0.03),
      point(ux(0), gate.b, Y0 + 0.03),
    ],
    uvs: TUNNEL_UVS,
  });
  for (const value of [gate.a, gate.b])
    bowl.quad(concrete, 0xcfcfc8, {
      corners: [
        point(ux(0), value, Y0),
        point(ux(1), value, Y0),
        point(ux(1), value, Y0 + TUN),
        point(ux(0), value, Y0 + TUN),
      ],
      uvs: TUNNEL_UVS,
    });
  bowl.quad(concrete, 0x8d8d88, {
    corners: [
      point(ux(0.195), gate.a, Y0 + TUN),
      point(ux(1), gate.a, Y0 + TUN),
      point(ux(1), gate.b, Y0 + TUN),
      point(ux(0.195), gate.b, Y0 + TUN),
    ],
    uvs: TUNNEL_UVS,
  });
  for (const value2 of [gate.a, gate.b])
    bowl.faces.triangle(
      concrete,
      0xcfcfc8,
      [point(ux(0), value2, Y0 + 1.1), point(ux(0.195), value2, Y0 + TUN), point(ux(0), value2, Y0 + TUN)],
      [
        [0, 0],
        [1, 1],
        [0, 1],
      ],
    );
}

/** Edges of the cut, lamps, portal, turnstiles and the sign */
function drawPortal(bowl: Bowl, gate: Gate): void {
  const ux = (first4: number): number => gate.s * (HA + (gate.u + 0.9 - HA) * first4);
  const { s, a, b } = gate;
  const middle = (a + b) / 2;
  bowl.part(point(ux(0.2), middle, Y0 + TUN + 0.3), [0.3, 1, b - a + 0.6], GREEN, ANG);
  for (let item = 1; item < 6; item++)
    bowl.part(point(ux(item / 6), middle, Y0 + TUN - 0.08), [0.25, 0.08, 2.4], 0xfff8de, ANG);
  for (const value3 of [a, b])
    bowl.part(
      point(ux(1) + s * 0.2, value3 + (value3 === a ? -0.35 : 0.35), Y0 + 2.9),
      [0.9, 5.8, 0.7],
      GREEN,
      ANG,
    );
  bowl.part(point(ux(1) + s * 0.2, middle, Y0 + 5.3), [0.9, 1.3, b - a + 1.4], GREEN, ANG);
  const deep = (s * (b - a)) / 2;
  const x = ux(1) + s * 0.68;
  bowl.quad(bowl.materials.gateSign, 0xffffff, {
    corners: [
      point(x, middle + deep, Y0 + 4.85),
      point(x, middle - deep, Y0 + 4.85),
      point(x, middle - deep, Y0 + 5.75),
      point(x, middle + deep, Y0 + 5.75),
    ],
  });
  for (const fourth of [-1.9, 0, 1.9])
    bowl.part(point(ux(1) + s * 2, middle + fourth, Y0 + 0.5), [0.5, 1, 0.14], 0x8b9194, ANG);
}

function drawGate(bowl: Bowl, side: Side, gate: Gate): void {
  drawTunnel(bowl, gate);
  drawSeats(bowl, side, [0.195, 1]);
  bowl.wall(bowl.materials.concrete, 0xb9b9b4, [side.i, 1], [rake(1), rake(1) + 1]);
  drawPortal(bowl, gate);
}

/** Dark top, underside, fascia with a red line */
function drawRoof(bowl: Bowl, i: number): void {
  const { roofM } = bowl.materials;
  bowl.band(roofM, 0x7b8185, i, { t: [EDGE, 1.03], y: [ROOF_I + 0.7, ROOF_O + 0.75], picture: [6, 6] });
  bowl.band(roofM, 0x5c6367, i, { t: [EDGE, 1.03], y: [ROOF_I, ROOF_O], picture: [6, 6] });
  bowl.wall(roofM, 0x30373b, [i, EDGE], [ROOF_I, ROOF_I + 0.55]);
  bowl.wall(roofM, 0x9a3229, [i, EDGE], [ROOF_I + 0.55, ROOF_I + 0.8]);
  bowl.wall(roofM, 0x3a4145, [i, 1.03], [ROOF_O - 0.1, ROOF_O + 0.85]);
}

/** North side: concrete base and the blue glass front */
function drawNorthFront(bowl: Bowl, i: number): void {
  const { concrete, office, roofM } = bowl.materials;
  const step2 = i + 1;
  const [u0, v0] = bowl.outer(i);
  const [u1, v1] = bowl.outer(step2);
  bowl.quad(concrete, 0xb4b4ae, {
    corners: [point(u0, v0, -22), point(u1, v1, -22), point(u1, v1, Y0 + 0.9), point(u0, v0, Y0 + 0.9)],
    uvs: [
      [bowl.alongOuter(i) / 4, 0],
      [bowl.alongOuter(step2) / 4, 0],
      [bowl.alongOuter(step2) / 4, 3],
      [bowl.alongOuter(i) / 4, 3],
    ],
  });
  bowl.wall(office, 0xffffff, [i, 1], [0.9, 20.9], [24, 20]);
  bowl.wall(roofM, 0x1f262b, [i, 0.93], [20.9, ROOF_O]);
  bowl.band(concrete, 0x6c7275, i, { t: [0.93, 1.01], y: [20.9, 20.9] });
  const rot = Math.atan2(-(-(u1 - u0) * SI + (v1 - v0) * CO), (u1 - u0) * CO + (v1 - v0) * SI);
  bowl.part(point((u0 + u1) / 2, (v0 + v1) / 2 - 0.22, Y0 - 2), [3.4, 2.6, 0.25], 0x22282c, rot + Math.PI);
}

const SHOP_UVS = [
  [0, 0],
  [2, 0],
  [2, 1],
  [0, 1],
] as const;

function drawShopWindow(
  bowl: Bowl,
  i: number,
  kind: number,
  [tile2, y0, y1]: readonly [number, number, number],
): void {
  const glasses = bowl.tools.kit.materials.shopWindows;
  const material = glasses[kind % 6];
  if (!material) return;
  bowl.quad(material, 0xffffff, {
    corners: [
      bowl.pt(i, tile2, y0),
      bowl.pt(i + 1, tile2, y0),
      bowl.pt(i + 1, tile2, y1),
      bowl.pt(i, tile2, y1),
    ],
    uvs: SHOP_UVS,
  });
}

/** Shops under the concrete slab, the terrace above them */
function drawShops(bowl: Bowl, i: number): void {
  const { concrete } = bowl.materials;
  bowl.wall(concrete, 0xa5a59f, [i, 0.93], [-12, 0.1]);
  drawShopWindow(bowl, i, i, [0.93, 0.1, SLAB]);
  bowl.wall(concrete, 0x33393c, [i, 0.928], [2.95, SLAB]);
  if (bowl.outer(i)[2] < -13 && bowl.outer(i + 1)[2] < -12.5)
    drawShopWindow(bowl, i, i + 2, [0.94, -4.3, -0.35]);
  bowl.band(concrete, 0x9b9b95, i, { t: [0.93, 1.06], y: [SLAB, SLAB] });
  bowl.wall(concrete, CONCRETE_LIGHT, [i, 1.06], [SLAB, DECK + 0.5], [8, 8]);
  bowl.band(concrete, 0xb2b0a9, i, { t: [1.045, 1.06], y: [DECK + 0.5, DECK + 0.5] });
  bowl.wall(concrete, CONCRETE_LIGHT, [i, 1.045], [DECK, DECK + 0.5]);
}

/** Base with the shops, sloping underside and perforated sheet */
function drawOuterBase(bowl: Bowl, i: number, isOpen: boolean): void {
  const { concrete, tiers, perf } = bowl.materials;
  if (isOpen) drawShops(bowl, i);
  bowl.band(concrete, 0x9f9e98, i, { t: [0.66, 1.06], y: [DECK, DECK] });
  bowl.wall(concrete, 0x777b7d, [i, 0.7], [DECK, DECK + 2]);
  bowl.quad(tiers, 0xf4f6f6, {
    corners: [
      bowl.pt(i, 0.7, DECK + 1.4),
      bowl.pt(i + 1, 0.7, DECK + 1.4),
      bowl.pt(i + 1, 1, MESH),
      bowl.pt(i, 1, MESH),
    ],
    uvs: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  });
  bowl.wall(perf, 0xffffff, [i, 1.005], [MESH, GAP], [8, 2.1]);
}

export function drawStands(bowl: Bowl): void {
  for (let i = 0; i < bowl.count; i++) {
    const [u0, v0] = bowl.outer(i);
    const [u1, v1] = bowl.outer(i + 1);
    const gate = bowl.plan.gateAt.get(i);
    const side: Side = {
      i,
      isMain: bowl.isMain(i),
      isSouth: v0 > 50 && v1 > 50,
      isEnd: Math.abs(u0) > 75 && Math.abs(u1) > 75,
    };
    if (gate) drawGate(bowl, side, gate);
    else drawRank(bowl, side);
    drawRoof(bowl, i);
    if (side.isMain) drawNorthFront(bowl, i);
    else drawOuterBase(bowl, i, !gate);
  }
}
