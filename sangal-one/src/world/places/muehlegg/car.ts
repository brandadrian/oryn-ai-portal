import { createSurface } from '../../rendering/materials';
import type { CarMaterials } from './materials';
import { YAW, type Slope } from './slope';
import type { Site } from './site';

const LOW_END = 5;
const HIGH_END = 10.4;
const HALF_WIDTH = 1.16;
const FLOOR_H = 0.62;
const EAVE_H = 2.85;
const ORANGE = 0xe23c1e;
const DARK = 0x1f2326;

interface Car {
  site: Site;
  slope: Slope;
  materials: CarMaterials;
}

/** Red frame, large windows with a slanted upper edge and the writing */
function drawSide({ slope, materials }: Car, across: number): void {
  const [lower, upper, floor, eave] = [LOW_END, HIGH_END, FLOOR_H, EAVE_H];
  slope.bar([lower, across, floor + 0.28], [upper, across, floor + 0.28], 0.5, 0.08, ORANGE);
  slope.face(materials.red, [
    [lower, across, 2.45],
    [upper, across, 1.95],
    [upper, across, eave],
    [lower, across, eave],
  ]);
  for (const along of [lower + 0.07, (lower + upper) / 2, upper - 0.07])
    slope.bar([along, across, floor], [along, across, eave], 0.14, 0.09, ORANGE);
  slope.face(materials.glass, [
    [lower, across, floor + 0.5],
    [upper, across, floor + 0.5],
    [upper, across, 2.02],
    [lower, across, 2.5],
  ]);
  slope.bar([lower + 0.1, across * 0.97, 1.5], [upper - 0.1, across * 0.97, 1.42], 0.05, 0.04, 0xc9cdcd);
  const out = across > 0 ? across + 0.05 : across - 0.05;
  const [left, right] = across > 0 ? [upper - 1.9, upper - 0.35] : [upper - 0.35, upper - 1.9];
  slope.face(materials.text, [
    [left, out, 2.2],
    [right, out, 2.2],
    [right, out, 2.62],
    [left, out, 2.62],
  ]);
}

function drawEnd({ site, slope, materials }: Car, along: number, out: number): void {
  const [halfWidth, floor, eave] = [HALF_WIDTH, FLOOR_H, EAVE_H];
  for (const across of [-halfWidth + 0.06, halfWidth - 0.06])
    slope.bar([along, across, floor], [along, across, eave], 0.12, 0.14, ORANGE);
  slope.face(materials.red, [
    [along, -halfWidth, 2.75],
    [along, halfWidth, 2.75],
    [along, halfWidth, eave + 0.05],
    [along, -halfWidth, eave + 0.05],
  ]);
  slope.face(materials.glass, [
    [along, -halfWidth, floor],
    [along, halfWidth, floor],
    [along, halfWidth, 2.75],
    [along, -halfWidth, 2.75],
  ]);
  for (const across of [-0.52, 0, 0.52])
    slope.bar([along + out * 0.03, across, floor], [along + out * 0.03, across, 2.75], 0.05, 0.07, DARK);
  for (const up of [1.35, 1.75])
    for (let across = -0.9; across < 1; across += 0.18)
      site.batch.part('part', slope.at(along + out * 0.06, across, up), [0.02, 0.08, 0.09], YAW, 0xf0f0ec);
}

/** Curved grey roof with writing */
function drawRoof({ site, slope, materials }: Car): void {
  const [lower, upper, halfWidth, eave] = [LOW_END, HIGH_END, HALF_WIDTH, EAVE_H];
  const steps = 8;
  const arc = (i: number): [number, number] => [
    -halfWidth * 1.04 * Math.cos((Math.PI * i) / steps),
    eave + 0.52 * Math.sin((Math.PI * i) / steps),
  ];
  for (let i = 0; i < steps; i++) {
    const [v0, h0] = arc(i);
    const [v1, h1] = arc(i + 1);
    slope.face(
      materials.roof,
      [
        [lower - 0.12, v0, h0],
        [upper + 0.12, v0, h0],
        [upper + 0.12, v1, h1],
        [lower - 0.12, v1, h1],
      ],
      3,
      0.3,
    );
    for (const along of [lower, upper])
      site.batch.quad(
        materials.red,
        [
          slope.at(along, v0, eave),
          slope.at(along, v1, eave),
          slope.at(along, v1, h1 - 0.03),
          slope.at(along, v0, h0 - 0.03),
        ],
        1,
        1,
      );
  }
  slope.face(materials.roofText, [
    [upper - 0.5, 0.3, eave + 0.535],
    [lower + 1.2, 0.3, eave + 0.535],
    [lower + 1.2, -0.3, eave + 0.545],
    [upper - 0.5, -0.3, eave + 0.545],
  ]);
}

/** Red car of the funicular with seats and undercarriage */
export function drawCar(site: Site, slope: Slope, materials: CarMaterials): void {
  const car = { site, slope, materials };
  const [lower, upper, halfWidth, floor] = [LOW_END, HIGH_END, HALF_WIDTH, FLOOR_H];
  for (const across of [-halfWidth, halfWidth]) drawSide(car, across);
  slope.face(createSurface(null, 0x3a3d3e), [
    [lower, -halfWidth, floor],
    [upper, -halfWidth, floor],
    [upper, halfWidth, floor],
    [lower, halfWidth, floor],
  ]);
  for (let i = 0; i < 4; i++) {
    const [from, to] = [lower + 0.5 + i * 1.3, lower + 0.9 + i * 1.3];
    slope.bar([from, -0.9, floor + 0.1], [to, -0.9, floor + 0.1], 0.35, 0.3, 0x6b4a34);
    slope.bar([from, 0.9, floor + 0.2], [to, 0.9, floor + 0.2], 0.35, 0.3, 0x6b4a34);
  }
  drawEnd(car, lower, -1);
  drawEnd(car, upper, 1);
  drawRoof(car);
  slope.bar([lower + 0.1, 0, 0.38], [upper - 0.1, 0, 0.38], 0.34, 1.7, DARK);
  for (const along of [lower + 0.8, upper - 0.8])
    for (const across of [-0.5, 0.5])
      slope.bar([along - 0.3, across, 0.3], [along + 0.3, across, 0.3], 0.42, 0.12, 0x45484a);
}
