import type { MeshStandardMaterial } from 'three';
import type { SurveyedWall } from '../east-tools';
import type { Plane } from './plane';
import { drawGlass } from './shopfront';
import { planeOf, type GrabenWork } from './work';

export const UNION_METAL = 0x33383a;
const BAND = 0xdcd3bf;
const FLOORS = [4.75, 7.9, 11.05, 14.2];

/** Which shop window picture stands at a place of the ground floor */
export type ShopAt = (plane: Plane, along: number) => number;

/** Floors of the stone grid of 1951 */
function drawFloors(plane: Plane, [count, spacing]: readonly [number, number], top: number): void {
  const { length, base } = plane;
  for (const up of FLOORS) {
    if (up < base - 0.2 || up + 2.9 > top + 0.6) continue;
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) * spacing - (length - 1.1) / 2;
      plane.part(
        [along, up + 1.42, 0.05],
        [1.42, 1.72, 1],
        0xdbe2e6,
        (i * 5 + (up | 0)) % 7 < 2 ? 'curtain' : 'pane',
      );
      for (const offset of [-0.72, 0, 0.72])
        plane.part([along + offset, up + 1.42, 0.1], [0.06, 1.76, 0.07], UNION_METAL);
      for (const offset of [0.55, 2.3, 1.85])
        plane.part([along, up + offset, 0.1], [1.48, 0.06, 0.07], UNION_METAL);
      plane.part([along, up + 0.3, 0.07], [1.42, 0.26, 0.04], 0x4b4e4c);
    }
    for (let i = 0; i <= count; i++)
      plane.part([i * spacing - (length - 1.1) / 2, up + 1.3, 0.17], [0.3, 2.9, 0.16], BAND);
    plane.part([0, up - 0.02, 0.2], [length, 0.22, 0.18], BAND);
  }
}

/** Set-back storey under the flat roof */
function drawAttic(plane: Plane): void {
  const { length } = plane;
  plane.part([0, 17.5, 0.3], [length + 0.3, 0.28, 0.5], BAND);
  plane.part([0, 19.05, 0.06], [length, 2.75, 0.05], 0x3b3f3f);
  const count = Math.max(1, Math.round(length / 2.1));
  for (let i = 0; i < count; i++)
    plane.part(
      [((i + 0.5) * length) / count - length / 2, 19, 0.1],
      [length / count - 0.3, 2.1, 1],
      0xd5dee4,
      'pane',
    );
  for (let i = 0; i <= count; i++)
    plane.part([(i * length) / count - length / 2, 19.05, 0.16], [0.14, 2.75, 0.1], 0xb9b2a0);
  plane.part([0, 18.45, 0.52], [length, 0.05, 0.05], 0x8d9292);
  for (let along = -length / 2; along < length / 2; along += 1.3)
    plane.part([along, 18.1, 0.52], [0.04, 0.7, 0.04], 0x8d9292, 'trim');
  plane.part([0, 20.5, 1.15], [length + 1.2, 0.26, 1.3], 0x6a6e6c);
}

/** Tall shop windows, pillars and canopy */
function drawGroundFloor(work: GrabenWork, plane: Plane, shop: ShopAt | null): void {
  const { length, base } = plane;
  const from = -length / 2 + 0.3;
  const to = length / 2 - 0.3;
  const count = Math.max(1, Math.round((to - from) / 3.3));
  const width = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const left = from + i * width;
    const kind = shop?.(plane, left + width / 2) ?? 5;
    drawGlass(work, plane, [left + 0.2, left + width - 0.2], [base + 0.1, 4.05], {
      kind,
      frame: UNION_METAL,
      fields: 2,
      top: 0.7,
    });
    plane.part([left, (base + 4.3) / 2, 0.16], [0.42, 4.4 - base, 0.2], 0xbfb59d);
  }
  plane.part([to, (base + 4.3) / 2, 0.16], [0.42, 4.4 - base, 0.2], 0xbfb59d);
  plane.part([0, 4.3, shop ? 0.75 : 0.2], [length + 0.2, 0.3, shop ? 1.5 : 0.4], 0x565b5b);
  plane.part([0, 4.12, shop ? 0.7 : 0.18], [length, 0.06, shop ? 1.4 : 0.3], 0xd8d5cb);
}

/** One wall of the Union building. `shop` gives a ground floor with shops a canopy. */
export function drawUnionWall(
  work: GrabenWork,
  wall: SurveyedWall,
  stone: MeshStandardMaterial,
  shop: ShopAt | null,
): Plane {
  const plane = planeOf(work, wall);
  const { length, base, eave } = plane;
  const isHigh = eave > 19;
  plane.quad(stone, [-length / 2, length / 2], [base - 0.3, eave], 0.03);
  if (length < 2.2) return plane;
  const count = Math.max(1, Math.floor((length - 1.1) / 1.92));
  drawFloors(plane, [count, (length - 1.1) / count], isHigh ? 17.55 : eave - 0.5);
  if (isHigh) drawAttic(plane);
  if (base <= 3) drawGroundFloor(work, plane, shop);
  return plane;
}
