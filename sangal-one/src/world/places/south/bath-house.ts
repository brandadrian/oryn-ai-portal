import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import { drawBeam, type HandPlace } from './hand-place';
import type { SouthMaterials } from './materials';
import { placeAt, type SouthSite } from './site';

export const BLUE = 0x5f86ab;
export const TEAL = 0x6f9c9b;
export const MINT_POST = 0xa9c6a8;
export const RED = 0xa93a30;
export const CONCRETE = 0x8c887c;
const CABIN_DOOR = 0x93ae8c;
const BARGE_WHITE = 0xd9d2bf;

/** A wooden bath of 1899 on concrete piers: open veranda to the water, cabins with framing to the land */
export interface BathHouse {
  x: number;
  z: number;
  /** Direction to the land */
  n: readonly [number, number];
  /** Length and width */
  L: number;
  W: number;
  /** Floor, eave, ridge and water */
  f: number;
  e: number;
  top: number;
  lv: number;
  /** Depth of the veranda */
  tief?: number;
  board?: Material;
  frame?: number;
  post?: number;
  wallPost?: number;
  rail?: boolean;
  /** Curtains at the left and right end of the veranda, their length */
  curt?: readonly number[];
  /** Gable ends at the left and right */
  ends?: readonly number[];
  land?: boolean;
  sill?: number;
  axis?: number;
  /** Concrete blocks under an end: side and length */
  block?: readonly (readonly [number, number])[];
}

/** Sizes that all parts of one bath share */
interface Bath {
  place: HandPlace;
  house: BathHouse;
  materials: SouthMaterials;
  board: Material;
  frame: number;
  a: number;
  b: number;
  front: number;
  cabins: number;
  land: number;
  height: number;
  bays: number;
  bay: number;
}

function drawFloor({ place, house, materials, a, b, front, cabins, bays, bay }: Bath): void {
  const { L, W, f, lv } = house;
  place.quad(
    materials.deck,
    [
      [b, f, front - 0.12],
      [a, f, front - 0.12],
      [a, f, cabins],
      [b, f, cabins],
    ],
    L / 2.2,
    (cabins - front) / 2.2,
  );
  place.box([0, f - 0.11, front - 0.1], [L, 0.22, 0.1], 0x8a8371);
  place.box([0, (f + lv) / 2 - 0.3, front + 1.5], [L - 0.1, f - lv + 0.5, 0.12], 0x45443c);
  for (let i = 0; i <= bays; i++)
    place.box(
      [Math.max(a + 0.2, Math.min(b - 0.2, a + i * bay)), (f + lv) / 2 - 0.5, front + 0.28],
      [0.38, f - lv + 0.7, 0.6],
      CONCRETE,
    );
  for (const [side, length] of house.block ?? [])
    place.box(
      [side < 0 ? a + length / 2 : b - length / 2, (f + lv) / 2 - 0.45, 0],
      [length, f - lv + 0.84, W + 0.12],
      CONCRETE,
    );
}

/** Wall of the cabins with doors and benches */
function drawCabins({ place, house, board, frame, a, b, cabins, height, bays, bay }: Bath): void {
  const { f, e } = house;
  place.wall(board, [b, a], [f, e], cabins);
  for (let i = 0; i < bays; i++) {
    const along2 = a + (i + 0.5) * bay;
    place.box(
      [along2 - bay / 2, f + height / 2, cabins - 0.05],
      [0.13, height, 0.1],
      house.wallPost ?? frame,
    );
    if (i % 2) {
      place.box([along2, f + 1.02, cabins - 0.03], [0.85, 2, 0.06], CABIN_DOOR);
      for (const y of [0.55, 1.45]) place.box([along2, f + y, cabins - 0.065], [0.6, 0.62, 0.03], 0x87a282);
      place.box([along2 + 0.33, f + 1, cabins - 0.09], [0.05, 0.12, 0.05], 0x3a3a36);
    } else {
      place.box([along2, f + 0.45, cabins - 0.25], [bay * 0.8, 0.06, 0.38], 0x9c9484);
      for (const item of [-1, 1])
        place.box([along2 + item * bay * 0.3, f + 0.22, cabins - 0.22], [0.06, 0.44, 0.3], 0x6f695c);
    }
  }
  place.box([0, f + 2.16, cabins - 0.05], [house.L, 0.12, 0.1], frame);
}

/** Posts with braces at the front of the veranda */
function drawVerandaPosts({ place, house, frame, a, b, front, height, bays, bay }: Bath): void {
  const { f, e, post } = house;
  if (post)
    for (let i = 0; i <= bays; i++) {
      const along3 = Math.max(a + 0.08, Math.min(b - 0.08, a + i * bay));
      place.box([along3, f + height / 2, front + 0.1], [0.14, height, 0.14], post);
      for (const item2 of [-1, 1])
        if (along3 + item2 * 0.5 > a && along3 + item2 * 0.5 < b)
          place.beam(
            [along3, e - 0.62, front + 0.1],
            [along3 + item2 * 0.48, e - 0.14, front + 0.1],
            [0.09, 0.09],
            post,
          );
    }
  place.box([0, e - 0.08, front + 0.1], [house.L, 0.18, 0.16], post ?? frame);
}

/** Parapet, fretwork frieze over the cabins and struts to the canopy */
function drawRail({ place, house, materials, frame, a, b, front, cabins, bays, bay }: Bath): void {
  const { f, e, L } = house;
  place.wall(materials.cream, [b, a], [f - 0.25, f + 0.95], front - 0.12);
  place.box([0, f + 1, front - 0.1], [L, 0.1, 0.34], 0x8b857a);
  place.box([0, f - 0.3, front - 0.14], [L, 0.16, 0.12], frame);
  place.box([0, e - 0.35, cabins - 0.06], [L, 0.5, 0.05], 0xd9dfc4);
  for (let along4 = a + 0.3; along4 < b; along4 += 0.42)
    place.box([along4, e - 0.35, cabins - 0.1], [0.2, 0.34, 0.02], 0x58706c);
  for (let i = 0; i <= bays; i++)
    place.beam([a + i * bay, e - 0.75, cabins], [a + i * bay, e + 0.0, front + 0.05], [0.1, 0.1], frame);
}

/** Side to the land: panels between studs, rails and braces */
function drawLandSide({ place, house, board, frame, a, b, land }: Bath): void {
  const { f, e, L } = house;
  if (house.land === false) {
    place.wall(board, [a, b], [f, e], land);
    return;
  }
  const sill = house.sill ?? f;
  const height = e - sill;
  place.wall(board, [a, b], [sill, e], land);
  place.box([0, sill + 0.06, land + 0.03], [L, 0.18, 0.1], 0x9b978c);
  for (const y of [sill + 0.28, sill + height * 0.5, e - 0.1])
    place.box([0, y, land + 0.05], [L, 0.13, 0.09], frame);
  const studs = Math.round(L / 1.3);
  const step = L / studs;
  for (let i = 0; i <= studs; i++) {
    place.box([a + i * step, sill + height / 2, land + 0.05], [0.13, height, 0.1], frame);
    if (i < studs && i % 4 === 1)
      place.beam(
        [a + (i + 1) * step, sill + 0.3, land + 0.05],
        [a + i * step, e - 0.2, land + 0.05],
        [0.12, 0.08],
        frame,
      );
    if (i < studs && i % 4 === 2)
      place.beam(
        [a + i * step, sill + 0.3, land + 0.05],
        [a + (i + 1) * step, e - 0.2, land + 0.05],
        [0.12, 0.08],
        frame,
      );
  }
}

/** Gable end with frame, cross braces and the gable triangle */
function drawGableEnd(
  { place, house, board, frame, a, b, front, land, height }: Bath,
  isRight: boolean,
): void {
  const { f, e, W, top } = house;
  const along5 = isRight ? b : a;
  const value = along5 + (isRight ? 1 : -1) * 0.05;
  const sill = house.sill ?? f;
  place.side(board, along5, [Math.min(f, sill) - 0.1, e], [front, land]);
  place.triangle(
    board,
    [
      [along5, e, front],
      [along5, e, land],
      [along5, top, 0],
    ],
    [0, 0, W / 2, 0, W / 4, (top - e) / 2],
  );
  for (const deep of [front + 0.07, 0, land - 0.07])
    place.box([value, (f + e) / 2, deep], [0.1, e - f, 0.14], frame);
  for (const y of [f + 0.06, f + height * 0.5, e]) place.box([value, y, 0], [0.1, 0.14, W], frame);
  place.box([value, (e + top) / 2, 0], [0.1, top - e, 0.12], frame);
  for (const side of [-1, 1]) {
    place.beam(
      [value, f + 0.1, side * 0.1],
      [value, f + height * 0.5, side * (W / 2 - 0.1)],
      [0.13, 0.08],
      frame,
    );
    place.beam(
      [value, e - 0.05, side * 0.1],
      [value, f + height * 0.5, side * (W / 2 - 0.1)],
      [0.13, 0.08],
      frame,
    );
  }
}

/** Draws a bath house and returns its place for more details */
export function drawBathHouse(site: SouthSite, house: BathHouse): HandPlace {
  const place = placeAt(site, house.x, house.z, Math.atan2(...house.n));
  const { L, W, f, e } = house;
  const bays = Math.round(L / (house.axis ?? 2.15));
  const bath: Bath = {
    place,
    house,
    materials: site.materials,
    board: house.board ?? site.materials.mint,
    frame: house.frame ?? TEAL,
    a: -L / 2,
    b: L / 2,
    front: -W / 2,
    cabins: -W / 2 + (house.tief ?? 1.45),
    land: W / 2,
    height: e - f,
    bays,
    bay: L / bays,
  };
  drawFloor(bath);
  drawCabins(bath);
  drawVerandaPosts(bath);
  if (house.rail) drawRail(bath);
  (house.curt ?? []).forEach((length, item3) => {
    if (length)
      place.wall(
        site.materials.curtain,
        [item3 ? bath.b - 0.1 : bath.a + length, item3 ? bath.b - length : bath.a + 0.1],
        [f + 0.12, e - 0.25],
        bath.front + 0.06,
        3.6,
      );
  });
  drawLandSide(bath);
  (house.ends ?? [1, 1]).forEach((isOn, item4) => {
    if (isOn) drawGableEnd(bath, item4 === 1);
  });
  return place;
}

/** Barge boards along measured roof edges: eave, ridge, eave */
export function drawBarge(
  site: SouthSite,
  [first, second, third]: readonly [Position, Position, Position],
  color = RED,
): void {
  for (const [from, to] of [
    [first, second],
    [second, third],
  ] as const) {
    const drop = 0.1;
    drawBeam(
      site.batch,
      [from[0], from[1] - drop, from[2]],
      [to[0], to[1] - drop, to[2]],
      [0.24, 0.07],
      color,
    );
    drawBeam(
      site.batch,
      [from[0], from[1] + 0.05, from[2]],
      [to[0], to[1] + 0.05, to[2]],
      [0.06, 0.16],
      BARGE_WHITE,
    );
  }
}

export const drawGutter = (
  site: SouthSite,
  [from, to]: readonly [Position, Position],
  color = 0x6d675c,
): void => {
  drawBeam(site.batch, [from[0], from[1] - 0.04, from[2]], [to[0], to[1] - 0.04, to[2]], [0.12, 0.13], color);
};
