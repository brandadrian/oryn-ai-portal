import { CircleGeometry, type Material, type Object3D } from 'three';
import type { Position } from '../../../shared/geometry';
import { addMesh } from '../../rendering/meshes';
import type { ChurchMaterials } from './church-materials';
import type { HandPlace } from './hand-place';
import { placeAt, type SouthSite } from './site';

export const R0 = -1.467;

export interface Church {
  site: SouthSite;
  F: HandPlace;
  materials: ChurchMaterials;
  group: Object3D;
}

type Spot = readonly [number, number];

/** Box whose height is given above the sea, the batch lifts it onto the ground again */
export function standingBox(
  { tools, batch }: SouthSite,
  [x, y, z]: Position,
  size: Position,
  color: number,
  body = tools.shapes.cube,
): void {
  batch.box([x, y - tools.groundAt(x, z), z], size, color, 0, body);
}

export function drawDial({ site, materials, group }: Church, step4: number): void {
  const radius2 = R0 + (step4 * Math.PI) / 2;
  const start = placeAt(site, 399.15 + 3.64 * Math.sin(radius2), 925.1 + 3.64 * Math.cos(radius2), radius2);
  const options2 = addMesh(group, new CircleGeometry(1.28, 36), materials.dial, start.at(0, 112.35, 0.2));
  options2.rotation.y = radius2;
  options2.castShadow = false;
  for (const sign5 of [-1, 1]) {
    start.part('schall', [sign5 * 1.32, 108.75, 0.16], [1.75, 2.02, 1]);
    start.part('ring', [sign5 * 1.32, 108.75, 0.1], [1.62, 1.95, 0.6], 0xa3917f);
  }
  start.box([0, 106.75, 0.14], [4.7, 0.14, 0.34], 0x5a5046);
  start.box([0, 108.4, 0.1], [0.62, 3.2, 0.1], 0xb5ab9d);
  start.box([0, 114.16, 0.16], [7.95, 0.2, 0.5], 0x4a3f36);
  if (step4 !== 2) for (const y of [96, 101]) start.box([0, y, 0.02], [0.5, 1.1, 0.06], 0x23282b);
}

const SPIRE_H = 3.98;
const SPIRE_FOOT = 114.3;
const SPIRE_TOP = 137.2;
const SPIRE_MID: readonly Spot[] = [
  [0, SPIRE_H],
  [SPIRE_H, 0],
  [0, -SPIRE_H],
  [-SPIRE_H, 0],
];
const SPIRE_CORNERS: readonly Spot[] = [
  [SPIRE_H, SPIRE_H],
  [SPIRE_H, -SPIRE_H],
  [-SPIRE_H, -SPIRE_H],
  [-SPIRE_H, SPIRE_H],
];

/** One side of the spire with the gusset below it */
function drawSpireSide(third2: HandPlace, material2: Material, i: number): void {
  const [first4, second3] = SPIRE_MID[i] ?? [0, 0];
  const [fourth2, eave2] = SPIRE_MID[(i + 1) % 4] ?? [0, 0];
  const [x, count2] = SPIRE_CORNERS[i] ?? [0, 0];
  const item4 = 0.2;
  const yk = SPIRE_FOOT + (SPIRE_TOP - SPIRE_FOOT) * item4;
  const step5 = (1 - item4) / 2;
  const knee: Position = [(first4 + fourth2) * step5, yk, (second3 + eave2) * step5];
  const start2: Position = [first4, SPIRE_FOOT + 0.02, second3];
  const far: Position = [fourth2, SPIRE_FOOT + 0.02, eave2];
  const edge: Position = [x * 1.02, SPIRE_FOOT, count2 * 1.02];
  third2.triangle(material2, [start2, far, [0, SPIRE_TOP, 0]], [0, 0, 4, 0, 2, 12]);
  const end: Position = [
    edge[0] + (knee[0] - edge[0]) * 0.42,
    edge[1] + (knee[1] - edge[1]) * 0.42 - 0.42,
    edge[2] + (knee[2] - edge[2]) * 0.42,
  ];
  third2.triangle(material2, [start2, edge, end], [0, 0, 3, 0, 2, 1.4]);
  third2.triangle(material2, [start2, end, knee], [0, 0, 2, 1.4, 1.5, 4]);
  third2.triangle(material2, [edge, far, end], [0, 0, 3, 0, 1, 1.4]);
  third2.triangle(material2, [end, far, knee], [1, 1.4, 3, 0, 1.5, 4]);
}

export function drawSpire({ site }: Church): void {
  const third3 = placeAt(site, 399.15, 925.1, R0);
  for (let i = 0; i < 4; i++) drawSpireSide(third3, site.materials.copper, i);
  const point5 = third3.at(0, 0, 0);
  const { cube, ball } = site.tools.shapes;
  standingBox(site, [point5[0], 137.5, point5[2]], [0.14, 0.9, 0.14], 0x5b4a38);
  standingBox(site, [point5[0], 138, point5[2]], [0.5, 0.5, 0.5], 0xb5803a, ball);
  standingBox(site, [point5[0], 139.2, point5[2]], [0.09, 2.1, 0.09], 0x3b3a36);
  site.batch.box(
    [point5[0], 139.5 - site.tools.groundAt(point5[0], point5[2]), point5[2]],
    [0.09, 0.09, 1.5],
    0x3b3a36,
    -0.104,
    cube,
  );
}

export function drawAisle({ site }: Church): void {
  const north = placeAt(site, 406.5, 904.9, R0 - Math.PI / 2);
  for (let i = 0; i < 8; i++) north.part('arch', [-12.6 + i * 3.6, 100.7, 0.12], [0.72, 0.85, 1], 0x28343b);
  const shore = placeAt(site, 405, 901.55, R0 - Math.PI / 2);
  for (const i of [-3, -2, -1, 2, 3])
    for (const step6 of [-0.42, 0.42])
      shore.part('arch', [i * 3.6 + step6, 93.9, 0.1], [0.5, 0.75, 1], 0x28343b);
}
