import { Color, type MeshStandardMaterial } from 'three';
import type { GrabenShop } from '../../../../content/schemas/graben';
import { createPlacedSurface } from '../../../rendering/materials';
import type { SurveyedWall } from '../east-tools';
import { drawPot, drawTable } from './garden';
import type { Plane } from './plane';
import { drawAwning, drawGlass } from './shopfront';
import { planeOf, wallsOf, type GrabenWork } from './work';

const ALU = 0x8d9396;
const FRAME = 0x3b4042;

/** Flat wing with a wide band above the shops */
function drawLowWing(work: GrabenWork, plane: Plane): void {
  const { length, base } = plane;
  plane.part([0, 4.55, 0.4], [length + 0.3, 2.3, 0.45], 0xb9bdbd);
  const count = Math.max(1, Math.round(length / 2.3));
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) * length) / count - length / 2;
    plane.part([along, 4.72, 0.64], [length / count - 0.2, 1.45, 1], 0xe6eef2, 'pane');
    plane.part([along + length / count / 2, 4.72, 0.66], [0.14, 1.6, 0.1], ALU);
  }
  plane.part([0, 5.55, 0.55], [length + 0.5, 0.2, 0.6], 0x8d9294);
  plane.part([0, 3.78, 0.5], [length + 0.3, 0.3, 0.5], 0xa9aead);
  if (base >= 1) return;
  const shops = Math.max(1, Math.round(length / 3));
  for (let i = 0; i < shops; i++)
    drawGlass(
      work,
      plane,
      [(i / shops - 0.5) * length + 0.12, ((i + 1) / shops - 0.5) * length - 0.12],
      [base + 0.05, 3.3],
      {
        kind: i % 2 ? 5 : 4,
        frame: FRAME,
        top: 0.5,
      },
    );
}

/** Ribbon windows of the upper floors */
function drawRibbons(plane: Plane): void {
  const { length, base } = plane;
  for (const up of [4.9, 8.45, 12, 15.55]) {
    if (up - 0.9 < base) continue;
    const count = Math.max(1, Math.round((length - 0.8) / 1.55));
    const spacing = (length - 0.8) / count;
    plane.part([0, up, 0.04], [length - 0.8, 1.62, 0.02], 0x4d5456);
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) * spacing - (length - 0.8) / 2;
      plane.part(
        [along, up, 0.07],
        [spacing - 0.12, 1.5, 1],
        0xdde6ea,
        (i * 3 + (up | 0)) % 5 ? 'pane' : 'curtain',
      );
      plane.part([along - spacing / 2, up, 0.14], [0.1, 1.62, 0.1], 0xd9dcda);
    }
    plane.part([0, up - 0.88, 0.2], [length - 0.6, 0.09, 0.2], 0xcfcfc9);
    plane.part([0, up + 0.86, 0.12], [length - 0.6, 0.08, 0.12], 0xcfcfc9);
  }
}

/** Awning, tables and tubs in front of the first café */
function drawCafe(work: GrabenWork, plane: Plane): void {
  const { length } = plane;
  drawAwning(work, plane, {
    from: -length / 2 + 0.4,
    to: length / 2 - 0.4,
    up: 3.2,
    out: 1.7,
    drop: 0.45,
    color: 0x8f2a33,
  });
  for (const along of [-3.6, -1.3, 1.1, 3.4])
    drawTable(work, plane.at(along, 1.1), along, 2, { color: 0x3c3a37 });
  drawPot(work, plane.at(-4.5, 1.1), 1.2);
  drawPot(work, plane.at(4.5, 1.1), 1.2);
}

function drawShopSign(work: GrabenWork, plane: Plane, { text, z, board, ink }: GrabenShop): void {
  const { length } = plane;
  const start = plane.at3(0, 0)[2];
  let along = (z - start) / (plane.at3(1, 0)[2] - start);
  if (Math.abs(along) > length / 2 - 0.4) return;
  const width = Math.min(4.6, length - 0.6);
  along = Math.max(-length / 2 + width / 2, Math.min(length / 2 - width / 2, along));
  plane.part([along, 3.56, 0.22], [width, 0.56, 0.1], new Color(board).getHex());
  plane.text(text, [along, 3.56, 0.285], 0.36, ink, { font: 'bold $ Georgia' });
  if (z < 0) drawCafe(work, plane);
}

/** Upper floors and shops of the office building */
function drawHighWing(work: GrabenWork, plane: Plane): void {
  const { length, base, eave } = plane;
  drawRibbons(plane);
  plane.part([0, eave - 0.05, 0.2], [length + 0.2, 0.24, 0.4], 0xa9acaa);
  if (base >= 1) return;
  const isEast = Math.sin(plane.turn) > 0.7;
  plane.part([0, 3.55, 0.16], [length, 0.24, 0.2], 0xc9c9c3);
  const count = Math.max(1, Math.round(length / 3.1));
  for (let i = 0; i < count; i++)
    drawGlass(
      work,
      plane,
      [(i / count - 0.5) * length + 0.16, ((i + 1) / count - 0.5) * length - 0.16],
      [base + 0.1, 3.25],
      {
        kind: isEast ? ([3, 0, 4, 3][i % 4] ?? 3) : 5,
        frame: FRAME,
        top: 0.5,
      },
    );
  if (isEast && length > 5) for (const shop of work.content.officeShops) drawShopSign(work, plane, shop);
}

function drawOfficeWall(work: GrabenWork, wall: SurveyedWall, panel: MeshStandardMaterial): void {
  const [, z, , endZ] = wall;
  if ((z + endZ) / 2 > 42) return;
  const plane = planeOf(work, wall);
  const { length, base, eave } = plane;
  plane.quad(panel, [-length / 2, length / 2], [base - 0.4, eave], 0.03);
  if (eave < 7) drawLowWing(work, plane);
  else if (length >= 2) drawHighWing(work, plane);
}

/** Office building at the Pärkli, Oberer Graben 12 to 16: ribbon windows and a glazed wing */
export function drawOfficeBuilding(work: GrabenWork): void {
  const panel = createPlacedSurface(work.site.tools.kit.plasters.get(8, false), 0xe4e3dd);
  for (const wall of wallsOf(work, work.content.houses.office)) drawOfficeWall(work, wall, panel);
}
