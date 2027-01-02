import type { MeshStandardMaterial } from 'three';
import type { SurveyedWall } from '../east-tools';
import type { Plane } from './plane';
import { planeOf, wallsOf, type GrabenWork } from './work';
import { drawWindow } from './windows';

const RAIL = 0x5c6361;

/** Arched shop windows and shuttered floors of the white house */
function drawWhiteAxis(plane: Plane, along: number, axis: number): void {
  for (const up of [6.1, 9.1, 12.1, 15.1]) {
    drawWindow(plane, [along, up], [1.1, 1.65], { stone: 0xc9c5b8, shutter: null });
    if ((axis * 3 + (up | 0)) % 4 === 0) plane.part([along, up + 0.3, 0.09], [1.05, 1, 0.05], 0x2f5b4a);
  }
  const { base } = plane;
  plane.part([along, base + 1.95, 0.06], [1.5, 2.5 / 1.9, 1], 0xd3dbe0, 'arch');
  plane.part([along, base + 1.95, 0.03], [1.53, 2.5 / 1.88, 0.9], 0xbcb6a6, 'ring');
  plane.part([along, base + 1.7, 0.1], [0.06, 2.2, 0.05], 0xf2f0ea);
  plane.part([along, base + 2.1, 0.1], [1.4, 0.06, 0.05], 0xf2f0ea);
}

/** Balconies with flower boxes */
function drawBalconies(work: GrabenWork, plane: Plane): void {
  for (const up of [8, 11]) {
    plane.part([1.2, up, 0.5], [2.6, 0.14, 1], 0xd2cdbf);
    plane.part([1.2, up + 0.95, 0.97], [2.6, 0.05, 0.05], RAIL);
    for (let i = 0; i <= 11; i++)
      plane.part([1.2 + (i / 11 - 0.5) * 2.5, up + 0.5, 0.96], [0.03, 0.9, 0.03], RAIL, 'trim');
    for (let i = 0; i < 9; i++) {
      const [x, , z] = plane.at3(1.2 + (i / 8 - 0.5) * 2.3, 0, 1.05);
      work.site.batch.part(
        'part',
        [x, up + 0.98, z],
        [0.26, 0.22, 0.2],
        [plane.turn, 0],
        i % 3 ? 0x4d7a3c : 0xc23b4a,
      );
    }
  }
}

function drawWhiteHouse(work: GrabenWork, plane: Plane, white: MeshStandardMaterial): void {
  const { length, base, eave } = plane;
  plane.quad(white, [-length / 2, length / 2], [base - 0.4, eave], 0.03);
  const count = 4;
  const spacing = length / count;
  for (let i = 0; i < count; i++) drawWhiteAxis(plane, (i + 0.5) * spacing - length / 2, i);
  plane.part([0, 4.5, 0.12], [length, 0.26, 0.22], 0xc9c5b8);
  plane.part([0, eave - 0.1, 0.4], [length + 0.2, 0.26, 0.6], 0xbab5a7);
  drawBalconies(work, plane);
}

/** Dark red house with windows in metal frames */
function drawRedHouse(plane: Plane): void {
  const { length, base, eave } = plane;
  const frame = 0x6d3634;
  plane.part([0, (base + eave) / 2, 0.04], [length, eave - base + 0.3, 0.12], 0x5b2b2b);
  const count = Math.max(1, Math.round(length / 1.45));
  const spacing = length / count;
  for (const up of [1.9, 5.2, 8.3, 11.4, 14.3]) {
    if (up > eave - 1) continue;
    const isShop = up < 3;
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) * spacing - length / 2;
      plane.part(
        [along, up, 0.14],
        [spacing - 0.16, isShop ? 2.6 : 2.2, 1],
        isShop ? 0xffe9c9 : 0xcfd8de,
        'pane',
      );
      plane.part([along, up + 0.55, 0.2], [spacing - 0.1, 0.07, 0.08], frame);
    }
    for (let i = 0; i <= count; i++)
      plane.part([i * spacing - length / 2, up, 0.24], [0.13, 2.9, 0.14], frame);
    plane.part([0, up - 1.5, 0.26], [length + 0.06, 0.42, 0.18], frame);
  }
  plane.part([0, eave + 0.05, 0.5], [length + 0.3, 0.3, 0.7], 0x4a2826);
}

function drawWall(work: GrabenWork, wall: SurveyedWall, white: MeshStandardMaterial): void {
  const plane = planeOf(work, wall);
  if (plane.length < 1) return;
  if (wall[1] < -10) drawWhiteHouse(work, plane, white);
  else drawRedHouse(plane);
}

/** Dark red house and white house with green shutters across from the Pärkli */
export function drawAcrossPark(work: GrabenWork, white: MeshStandardMaterial): void {
  for (const wall of wallsOf(work, work.content.houses.acrossPark)) drawWall(work, wall, white);
}
