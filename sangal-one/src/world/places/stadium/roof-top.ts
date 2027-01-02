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
/** Measures of the sign in the application to the city, without the sign of the sponsor */
const LETTERS = { width: 74.66, height: 5.3 };
/** On the photos of July 2026 the sign in the north hangs before the gap below the roof, a little to the west */
const LETTER_PLACES = [
  { sign: -1, across: -65, y: Y0 + 21.3, along: -3.4 },
  { sign: 1, across: 61.9, y: Y0 + ROOF_O + 0.9, along: 0 },
];
const LIGHT_STEEL = 0xc5cacc;

/** Frame with two posts, slanting struts and a field of lamps */
function drawFlood(
  bowl: Bowl,
  lamps: ColoredFaces,
  [along, value, deep]: readonly [number, number, number],
): void {
  const isAlong = Math.abs(deep) === 1;
  const at = (material2: number, fourth: number, y: number): Position =>
    isAlong
      ? point(along + material2, value - fourth * deep, Y0 + y)
      : point(along - fourth * Math.sign(deep) * -1 * -1, value + material2, Y0 + y);
  const second = ROOF_I + 0.5;
  const top = second + 5.2;
  for (const material3 of [-3.2, 3.2]) {
    bowl.bar(at(material3, 0, second), at(material3 * 1.02, -0.6, top), [0.16, 0.16], LIGHT_STEEL);
    bowl.bar(at(material3, 4, second), at(material3, -0.3, top - 1), [0.12, 0.12], LIGHT_STEEL);
  }
  for (const y of [top - 1.5, top]) bowl.bar(at(-4.1, -0.5, y), at(4.1, -0.5, y), [0.14, 0.14], LIGHT_STEEL);
  for (const y of [top - 1.5, top])
    for (let material4 = -3.8; material4 < 4; material4 += 1.08) {
      bowl.part(at(material4, -0.75, y), [0.62, 0.55, 0.5], 0x596064, ANG);
      const item = (dm: number, dy: number): Position => at(material4 + dm, -1.05, y + dy);
      lamps.quad(bowl.materials.lamp, 0xffffff, [
        item(-0.26, -0.24),
        item(0.26, -0.24),
        item(0.26, 0.24),
        item(-0.26, 0.24),
      ]);
    }
}

export function drawFloods(bowl: Bowl, lamps: ColoredFaces): void {
  for (const flood of FLOODS) drawFlood(bowl, lamps, flood);
}

/** Big letters on the roof edge, north and south */
export function drawRoofLetters(bowl: Bowl): void {
  const { roofLetters, roofShade } = bowl.materials;
  for (const { sign, across: value2, y, along } of LETTER_PLACES) {
    const deep2 = LETTERS.width / 2;
    const rise = LETTERS.height;
    for (const [material, options] of [
      [roofLetters, 0],
      [roofShade, -sign * 0.35],
    ] as const)
      bowl.quad(material, 0xffffff, {
        corners: [
          point(along - deep2 * sign, value2 + options, y),
          point(along + deep2 * sign, value2 + options, y),
          point(along + deep2 * sign, value2 + options, y + rise),
          point(along - deep2 * sign, value2 + options, y + rise),
        ],
      });
    bowl.part(point(along, value2 - sign * 0.18, y - 0.05), [deep2 * 2, 0.14, 0.3], STEEL, ANG);
    for (let material5 = -36; material5 <= 36; material5 += 6)
      bowl.bar(
        point(along + material5, value2 - sign * 0.3, y + 2.2),
        point(along + material5, value2 - sign * 2.4, y - 0.3),
        [0.1, 0.1],
        STEEL,
      );
  }
}

/** Video walls under the roof edge at both ends */
export function drawScreens(bowl: Bowl, faces: ColoredFaces): void {
  for (const sign2 of [-1, 1]) {
    const along2 = (HA + 4.2) * sign2;
    const value3 = sign2 < 0 ? -6 : 6;
    const y0 = Y0 + 17.2;
    const y1 = Y0 + 22.6;
    const deep3 = 6.4;
    faces.quad(bowl.materials.screen, 0xffffff, [
      point(along2, value3 - deep3 * sign2, y0),
      point(along2, value3 + deep3 * sign2, y0),
      point(along2, value3 + deep3 * sign2, y1),
      point(along2, value3 - deep3 * sign2, y1),
    ]);
    bowl.part(
      point(along2 + 0.35 * sign2, value3, (y0 + y1) / 2),
      [0.5, y1 - y0 + 0.5, deep3 * 2 + 0.5],
      0x22282b,
      ANG,
    );
    for (const material6 of [-4, 4])
      bowl.bar(
        point(along2 + 0.35 * sign2, value3 + material6, y1),
        point(along2 + 0.35 * sign2, value3 + material6, Y0 + ROOF_I),
        [0.16, 0.16],
        STEEL,
      );
  }
}
