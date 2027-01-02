// Floodlights and the big letters on the roof edge, video walls below it
import type { Position } from '../../../shared/geometry';
import type { ColoredFaces } from '../place-kit/colored-faces';
import { ROOF_I, ROOF_O, STEEL, type Bowl } from './bowl';
import { ANG, HA, Y0, point } from './plan';

const FLOODS = [
  [-27, -42, 1],
  [27, -42, 1],
  [-27, 42, -1],
  [27, 42, -1],
  [-61.5, -10, 2],
  [61.5, 10, -2],
] as const;
const LIGHT_STEEL = 0xc5cacc;

/** Frame with two posts, slanting struts and a field of lamps */
function drawFlood(bowl: Bowl, lamps: ColoredFaces, [u, v, w]: readonly [number, number, number]): void {
  const isAlong = Math.abs(w) === 1;
  const at = (m: number, d: number, y: number): Position =>
    isAlong ? point(u + m, v - d * w, Y0 + y) : point(u - d * Math.sign(w) * -1 * -1, v + m, Y0 + y);
  const b = ROOF_I + 0.5;
  const top = b + 5.2;
  for (const m of [-3.2, 3.2]) {
    bowl.bar(at(m, 0, b), at(m * 1.02, -0.6, top), [0.16, 0.16], LIGHT_STEEL);
    bowl.bar(at(m, 4, b), at(m, -0.3, top - 1), [0.12, 0.12], LIGHT_STEEL);
  }
  for (const y of [top - 1.5, top]) bowl.bar(at(-4.1, -0.5, y), at(4.1, -0.5, y), [0.14, 0.14], LIGHT_STEEL);
  for (const y of [top - 1.5, top])
    for (let m = -3.8; m < 4; m += 1.08) {
      bowl.part(at(m, -0.75, y), [0.62, 0.55, 0.5], 0x596064, ANG);
      const q = (dm: number, dy: number): Position => at(m + dm, -1.05, y + dy);
      lamps.quad(bowl.materials.lamp, 0xffffff, [
        q(-0.26, -0.24),
        q(0.26, -0.24),
        q(0.26, 0.24),
        q(-0.26, 0.24),
      ]);
    }
}

export function drawFloods(bowl: Bowl, lamps: ColoredFaces): void {
  for (const flood of FLOODS) drawFlood(bowl, lamps, flood);
}

/** Big letters on the roof edge, north and south */
export function drawRoofLetters(bowl: Bowl): void {
  const { roofLetters, roofShade } = bowl.materials;
  for (const s of [-1, 1]) {
    const v = s * (s < 0 ? 63.3 : 61.9);
    const y = Y0 + ROOF_O + 0.9;
    const w = 29;
    const h = 3.5;
    for (const [material, o] of [
      [roofLetters, 0],
      [roofShade, -s * 0.35],
    ] as const)
      bowl.quad(material, 0xffffff, {
        corners: [
          point(-w * s, v + o, y),
          point(w * s, v + o, y),
          point(w * s, v + o, y + h),
          point(-w * s, v + o, y + h),
        ],
      });
    bowl.part(point(0, v - s * 0.18, y - 0.05), [w * 2, 0.14, 0.3], STEEL, ANG);
    for (let m = -26; m <= 26; m += 5.8)
      bowl.bar(point(m, v - s * 0.3, y + 2.2), point(m, v - s * 2.4, y - 0.3), [0.1, 0.1], STEEL);
  }
}

/** Video walls under the roof edge at both ends */
export function drawScreens(bowl: Bowl, faces: ColoredFaces): void {
  for (const s of [-1, 1]) {
    const u = (HA + 4.2) * s;
    const v = s < 0 ? -6 : 6;
    const y0 = Y0 + 17.2;
    const y1 = Y0 + 22.6;
    const w = 6.4;
    faces.quad(bowl.materials.screen, 0xffffff, [
      point(u, v - w * s, y0),
      point(u, v + w * s, y0),
      point(u, v + w * s, y1),
      point(u, v - w * s, y1),
    ]);
    bowl.part(point(u + 0.35 * s, v, (y0 + y1) / 2), [0.5, y1 - y0 + 0.5, w * 2 + 0.5], 0x22282b, ANG);
    for (const m of [-4, 4])
      bowl.bar(point(u + 0.35 * s, v + m, y1), point(u + 0.35 * s, v + m, Y0 + ROOF_I), [0.16, 0.16], STEEL);
  }
}
