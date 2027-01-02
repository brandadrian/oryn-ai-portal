import { CircleGeometry, type Material, type Object3D } from 'three';
import { createSurface } from '../../rendering/materials';
import { addMesh } from '../../rendering/meshes';
import type { ChurchMaterials } from './church-materials';
import { drawBeam } from './hand-place';
import { drawMeasuredShape } from './measured-shape';
import { placeAt, type SouthSite } from './site';
import { addSolid } from './south-tile';

const CHURCH_ID = '308124544';
const WALL = 0xaba096;
const STONE2 = 0x8f8a80;
const DARKW = 0x3b322d;
import { drawAisle, drawDial, drawSpire, standingBox, R0, type Church } from './church-tower';

const Y0 = 91.75;

type Spot = readonly [number, number];

function drawShape({ site }: Church): void {
  const { tileDark, rough } = site.materials;
  drawMeasuredShape(site.batch, site.tile, {
    id: CHURCH_ID,
    pick: (point, value, roof) => {
      if (roof) return Math.min(...point.map((item) => item[1])) > 113.9 ? null : tileDark;
      return Math.abs(value[1]) > 0.5 ? null : rough;
    },
    metres: 2.4,
    fix: (point2) => {
      for (const item2 of point2) if (item2[1] > 114.2) item2[1] = 114.2;
    },
  });
}

function drawDisc({ F, group }: Church, [radius, deep]: Spot, material: Material): void {
  const options = addMesh(group, new CircleGeometry(radius, 40), material, F.at(-0.3, 100.35, deep));
  options.rotation.y = R0;
  options.castShadow = false;
}

function drawGable(church: Church): void {
  const { F } = church;
  for (const deep2 of [0.12]) {
    F.beam([-7.95, 102.72, deep2], [0, 107.62, deep2], [0.22, 0.34], DARKW);
    F.beam([8.25, 102.72, deep2], [0, 107.62, deep2], [0.22, 0.34], DARKW);
  }
  drawDisc(church, [1.72, 0.05], createSurface(null, 0xbab0a0));
  drawDisc(church, [1.52, 0.08], church.materials.darkGlass);
  F.box([-0.3, 98.62, 0.1], [1.2, 0.1, 0.2], 0x6b6257);
  for (const [along2, x] of [
    [-7.55, 1],
    [7.75, -1],
  ] as const) {
    F.box([along2, 95.6, 0.45], [1.15, 9.6, 0.9], WALL);
    F.box([along2 + x * -0.1, 92.8, 0.7], [1.5, 4, 1.1], WALL);
    F.box([along2, 100.45, 0.5], [1.4, 0.16, 1.2], DARKW);
    F.box([along2 + x * -0.1, 94.9, 0.75], [1.7, 0.14, 1.4], DARKW);
  }
}

function drawWindowsAndDoor({ F }: Church): void {
  for (const along3 of [-6.35, -5.65, 5.35, 6.05])
    F.part('arch', [along3, 93.9, 0.06], [0.46, 0.72, 1], 0x20262a);
  for (const along4 of [-5.95, 5.75]) F.box([along4, 93.15, 0.1], [1.5, 0.1, 0.18], STONE2);
  for (const sign of [-1, 1])
    for (const step of [-1, 0, 1])
      F.part('arch', [-0.4 + sign * 2.85 + step * 0.68, 93.95, 0.06], [0.46, 0.78, 1], 0x20262a);
  for (const sign2 of [-1, 1]) {
    F.box([-0.4 + sign2 * 2.85, 93.12, 0.1], [2.3, 0.1, 0.2], STONE2);
    F.box([-0.4 + sign2 * 2.5, 92.55, 0.05], [0.7, 0.75, 0.08], 0x6d675c);
    F.box([-0.4 + sign2 * 3.1, 92.2, 0.5], [2, 0.07, 0.5], 0x3f6a4a);
    F.box([-0.4 + sign2 * 3.1, 92.5, 0.28], [2, 0.4, 0.05], 0x3f6a4a);
  }
  F.box([-0.4, 93.4, 0.06], [3, 3.3, 0.1], 0x2a211b);
  for (let step2 = 0; step2 < 5; step2++) {
    F.box([-1.4 + step2 * 0.5, 93.35, 0.13], [0.42, 3, 0.06], step2 % 2 ? 0x4a3a2e : 0x3c2f26);
    for (const y of [92.5, 93.6, 94.5]) F.box([-1.4 + step2 * 0.5, y, 0.17], [0.28, 0.7, 0.02], 0x554335);
  }
  F.box([-0.75, 93.6, 0.2], [0.34, 0.24, 0.02], 0xd8b04a);
}

function drawColumn({ site, F }: Church, along5: number): void {
  const point3 = F.at(along5, 0, 3.05);
  const { cylinder } = site.tools.shapes;
  standingBox(site, [point3[0], 93.6, point3[2]], [0.66, 3.7, 0.66], 0x9d988e, cylinder);
  standingBox(site, [point3[0], 95.3, point3[2]], [0.84, 0.34, 0.84], 0x9d988e, cylinder);
  standingBox(site, [point3[0], 91.88, point3[2]], [0.86, 0.22, 0.86], 0x8f8a80, cylinder);
  F.box([along5, 95.52, 3.05], [0.86, 0.14, 0.86], 0x8a857b);
  for (let i = 0; i < 8; i++) {
    const first = (i * Math.PI) / 4;
    const item3 = F.at(along5 + 0.33 * Math.cos(first), 0, 3.05 + 0.33 * Math.sin(first));
    standingBox(site, [item3[0], 93.6, item3[2]], [0.07, 3.3, 0.07], 0x8b867c);
  }
}

function drawPorch(church: Church): void {
  const { F, site } = church;
  F.box([-0.4, Y0 - 0.5, 1.9], [10.6, 1, 3.9], 0xa39d90);
  for (const along6 of [-5.15, 4.35]) {
    F.box([along6, 93.65, 3.05], [0.72, 3.8, 0.72], 0x9a958b);
    F.box([along6, 95.5, 3.05], [0.84, 0.18, 0.84], 0x8a857b);
    F.box([along6, 93.65, 0.2], [0.6, 3.8, 0.4], 0x9a958b);
  }
  for (const along7 of [-2.05, 1.25]) drawColumn(church, along7);
  F.box([-0.4, 95.8, 3.05], [10.4, 0.45, 0.75], 0x918a7e);
  for (const along8 of [-5.2, 4.4]) F.box([along8, 95.8, 1.6], [0.6, 0.45, 3.1], 0x918a7e);
  F.quad(
    site.materials.cream,
    [
      [-5.5, 95.95, 0],
      [4.7, 95.95, 0],
      [4.7, 95.95, 3.4],
      [-5.5, 95.95, 3.4],
    ],
    5,
    1.6,
  );
  drawPorchRoof(church);
}

function drawPorchRoof({ F, site }: Church): void {
  const first2 = -5.95;
  const second = 5.15;
  const eave = 96.05;
  const rise = 97.95;
  const deep3 = 3.75;
  const { tileDark } = site.materials;
  F.quad(
    tileDark,
    [
      [first2, eave, deep3],
      [second, eave, deep3],
      [second - 0.95, rise, 0.02],
      [first2 + 0.95, rise, 0.02],
    ],
    4.6,
    1.8,
  );
  F.triangle(
    tileDark,
    [
      [first2, eave, 0],
      [first2, eave, deep3],
      [first2 + 0.95, rise, 0.02],
    ],
    [0, 0, 1.6, 0, 0.8, 1],
  );
  F.triangle(
    tileDark,
    [
      [second, eave, deep3],
      [second, eave, 0],
      [second - 0.95, rise, 0.02],
    ],
    [0, 0, 1.6, 0, 0.8, 1],
  );
  F.box([(first2 + second) / 2, eave - 0.03, deep3 + 0.02], [second - first2, 0.13, 0.13], 0x4f4a44);
  for (const along9 of [first2 + 0.2, second - 0.2])
    F.box([along9, 93.9, deep3 - 0.2], [0.09, 4.2, 0.09], 0x4a4540);
}

function drawPier({ site, F, materials }: Church, along10: number): void {
  F.wall(materials.rubble, [along10 - 0.55, along10 + 0.55], [90.3, 93], 4.75, 1.4);
  F.wall(materials.rubble, [along10 - 0.55, along10 + 0.55], [90.3, 93], 3.65, 1.4);
  for (const sign3 of [-0.55, 0.55]) F.side(materials.rubble, along10 + sign3, [90.3, 93], [3.65, 4.75], 1.4);
  F.box([along10, 93.06, 4.2], [1.3, 0.14, 1.3], 0x8d8779);
  const point4 = F.at(along10, 0, 4.2);
  standingBox(site, [point4[0], 93.38, point4[2]], [0.42, 0.56, 0.42], 0x8a8578, site.tools.shapes.ball);
  F.box([along10 + Math.sign(along10) * 0.25, 91.3, 5.35], [0.5, 2.1, 1.3], 0xbdb7ab);
}

function drawStairs(church: Church): void {
  const { F } = church;
  for (let i = 0; i < 6; i++)
    F.box(
      [-0.4, Y0 - 0.16 - i * 0.155, 3.95 + i * 0.33],
      [7.9 + i * 0.18, 0.2, 0.44],
      i % 2 ? 0xa9a396 : 0xb1ab9e,
    );
  F.box([-0.4, 90.6, 4.9], [8, 0.6, 2.2], 0x8f897c);
  for (const along11 of [-4.95, 4.15]) drawPier(church, along11);
}

function drawWallStone(
  church: Church,
  [atX, atZ]: Spot,
  [toX, toZ]: Spot,
  [nx, nz, top]: readonly [number, number, number],
): void {
  const { site, materials } = church;
  const base = Math.min(site.tools.groundAt(atX, atZ), site.tools.groundAt(toX, toZ)) - 0.9;
  for (const sign4 of [-1, 1])
    site.batch.quad(
      materials.stained,
      [
        [atX + nx * sign4, base, atZ + nz * sign4],
        [toX + nx * sign4, base, toZ + nz * sign4],
        [toX + nx * sign4, top, toZ + nz * sign4],
        [atX + nx * sign4, top, atZ + nz * sign4],
      ],
      (toX - atX || toZ - atZ) / 8 || 0.5,
      1,
    );
  drawBeam(site.batch, [atX, top + 0.05, atZ], [toX, top + 0.05, toZ], [0.11, 0.46], 0x8f897c);
}

/** Retaining wall along the street */
function drawStreetWall(church: Church, points: readonly Spot[], top: number): void {
  for (let i = 1; i < points.length; i++) {
    const [first3, second2] = points[i - 1] ?? [0, 0];
    const [third, fourth] = points[i] ?? [0, 0];
    const length = Math.hypot(third - first3, fourth - second2);
    const count = Math.ceil(length / 4);
    const across = [((fourth - second2) / length) * 0.16, (-(third - first3) / length) * 0.16, top] as const;
    for (let step3 = 0; step3 < count; step3++)
      drawWallStone(
        church,
        [first3 + ((third - first3) * step3) / count, second2 + ((fourth - second2) * step3) / count],
        [
          first3 + ((third - first3) * (step3 + 1)) / count,
          second2 + ((fourth - second2) * (step3 + 1)) / count,
        ],
        across,
      );
    addSolid(church.site.tile, [
      [first3 - 0.2, second2 - 0.2],
      [first3 + 0.2, second2 + 0.2],
      [third + 0.2, fourth + 0.2],
      [third - 0.2, fourth - 0.2],
    ]);
  }
}

function drawGrounds(church: Church, streetName: string): void {
  const { F, site } = church;
  drawStreetWall(
    church,
    [
      [387.35, 908.9],
      [388.2, 902.2],
      [391, 898.8],
      [396, 897.1],
      [404.6, 896.2],
    ],
    92.15,
  );
  drawStreetWall(
    church,
    [
      [388.15, 918.8],
      [389.3, 926.5],
      [391.4, 934.5],
    ],
    92.25,
  );
  F.box([-6.3, 91.6, 5.66], [1.1, 0.8, 0.06], 0xd9dcd8);
  F.box([-6.5, 91.7, 5.7], [0.3, 0.3, 0.03], 0xd9772e);
  F.box([5.9, 91.6, 5.66], [0.6, 0.75, 0.06], 0xdfe2de);
  F.box([12.5, 92.2, 5.9], [0.07, 3.2, 0.07], 0xc9cccc);
  F.box([12.5 + 0.05, 93.2, 5.95], [0.34, 0.9, 0.05], 0x2b62a8);
  F.wall(site.labels.get(streetName, '#22314f', '#ffffff'), [6.9, 8], [91.85, 92.05], 5.56, 99);
}

/** Herz-Jesu church: measured shape in rough plaster, dark tile roof, copper spire, round window, porch and stairs */
export function drawChurch(
  site: SouthSite,
  materials: ChurchMaterials,
  group: Object3D,
  streetName: string,
): void {
  const church: Church = { site, materials, group, F: placeAt(site, 392.36, 914.2, R0) };
  drawShape(church);
  drawGable(church);
  drawWindowsAndDoor(church);
  drawPorch(church);
  drawStairs(church);
  drawGrounds(church, streetName);
  for (let step7 = 0; step7 < 4; step7++) drawDial(church, step7);
  drawSpire(church);
  drawAisle(church);
}
