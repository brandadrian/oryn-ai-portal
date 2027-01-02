import type { MeshStandardMaterial } from 'three';
import { drawRow } from './row';
import { drawAwning, drawGlass } from './shopfront';
import type { Plane } from './plane';
import { nearestWall, type GrabenWork } from './work';

const GOLD = '#a87422';
const SHUTTER = 0x9aa695;
const AWNING = 0x9fada8;
const PLINTH = 0xe6e0d2;

export interface SeegerWalls {
  /** Narrow side at the Graben */
  east: Plane;
  /** Long side at Bahnhofstrasse */
  north: Plane;
  /** Length of the café on the long side */
  cafeEnd: number;
}

/** Upper floors of the house and the plaster above the ground floor */
function drawUpperFloors(
  plane: Plane,
  [from, to]: readonly [number, number],
  wall: MeshStandardMaterial,
  look: { count: number; shut: number[]; dormers: number },
): [number, number] {
  drawRow(plane, [from, to], {
    wall,
    count: look.count,
    shutter: SHUTTER,
    hasGround: false,
    dormers: look.dormers,
    shut: look.shut,
  });
  const bottom = plane.base - 0.1;
  const top = plane.eave - 7.45;
  plane.quad(wall, [from, to], [bottom - 0.5, plane.eave - 7], 0.035);
  return [bottom, top];
}

function drawEntranceDoor(plane: Plane, bottom: number): void {
  plane.part([0, bottom + 1.2, 0.12], [1.7, 2.5, 0.06], 0x3a342d);
  for (const side of [-0.42, 0.42]) {
    plane.part([side, bottom + 1.45, 0.17], [0.72, 1.9, 1], 0xcfd6d8, 'pane');
    for (const offset of [-0.36, 0, 0.36])
      plane.part([side + offset, bottom + 1.2, 0.2], [offset ? 0.07 : 0.03, 2.4, 0.05], 0xf1ede2);
    for (const up of [0.05, 0.75, 2.35]) plane.part([side, bottom + up, 0.2], [0.76, 0.09, 0.05], 0xf1ede2);
    for (let i = -3; i < 4; i++)
      plane.part([side + i * 0.09, bottom + 0.42, 0.2], [0.03, 0.62, 0.03], 0xf1ede2, 'trim');
  }
  for (const side of [-1, 1]) {
    plane.part([side * 1.1, bottom + 1.75, 0.28], [0.36, 0.62, 0.04], 0x23483d);
    plane.text('SEEGER', [side * 1.1, bottom + 1.85, 0.315], 0.07, '#f2ead4', { font: '$ Georgia' });
    plane.part([side * 1.1, bottom + 1.05, 0.3], [0.14, 0.4, 0.14], 0x2b2b29);
    plane.part([side * 1.1, bottom + 1.05, 0.32], [0.1, 0.3, 0.13], 0xffe3ad);
  }
}

/** Narrow side at the Graben with the entrance of 1912 */
function drawEntrance(work: GrabenWork, plane: Plane, wall: MeshStandardMaterial): void {
  const eave = plane.eave;
  const [bottom, top] = drawUpperFloors(plane, [-plane.length / 2, plane.length / 2], wall, {
    count: 5,
    shut: [2, 6, 7, 8, 9],
    dormers: 1,
  });
  for (const [from, to] of [
    [-5.3, -1.35],
    [1.35, 5.3],
  ] as const)
    drawGlass(work, plane, [from, to], [bottom + 0.55, top], {
      kind: 3,
      frame: 0xd8cfbb,
      fields: 5,
      top: 0.55,
      out: 0.1,
    });
  for (const along of [-5.75, -1.1, 1.1, 5.75])
    plane.part(
      [along, (bottom + top) / 2 + 0.15, 0.16],
      [along * along > 20 ? 0.7 : 0.42, top - bottom + 0.5, 0.2],
      PLINTH,
    );
  plane.part([0, top - 0.28, 0.2], [2.3, 0.66, 0.24], PLINTH);
  plane.text('· 1912 ·', [0, top - 0.25, 0.335], 0.24, '#5c5a4c', { font: '$ Georgia' });
  drawEntranceDoor(plane, bottom);
  drawAwning(work, plane, { from: -6.5, to: 6.5, up: eave - 7.15, out: 2.9, drop: 0.45, color: AWNING });
  plane.text('Seegerhaus', [0, eave - 3.6, 0.09], 0.56, GOLD, { font: 'bold $ Georgia', spacing: 2 });
  plane.part([5.35, eave - 6.7, 0.07], [0.78, 0.2, 0.03], 0x24407c);
  plane.text('Oberer Graben', [5.35, eave - 6.7, 0.1], 0.1, '#f4f4f0');
  plane.part([-5.75, eave - 6.9, 0.07], [0.22, 0.2, 0.03], 0x24407c);
  plane.text('2', [-5.75, eave - 6.9, 0.1], 0.13, '#f4f4f0');
}

/** Long side at Bahnhofstrasse: six axes of the café, then the neighbouring house */
function drawStreetSide(
  work: GrabenWork,
  plane: Plane,
  [cream, white]: readonly [MeshStandardMaterial, MeshStandardMaterial],
): number {
  const start = -plane.length / 2;
  const end = start + 16.9;
  const eave = plane.eave;
  const [bottom, top] = drawUpperFloors(plane, [start, end], cream, { count: 6, shut: [9], dormers: 4 });
  for (let i = 0; i < 7; i++) {
    const from = start + 0.55 + i * 2.3;
    const to = from + 1.95;
    drawGlass(work, plane, [from, to], [bottom + 0.55, top], {
      kind: i % 3 === 2 ? 2 : 3,
      frame: 0xd8cfbb,
      fields: 3,
      top: 0.55,
    });
    plane.part([to + 0.17, (bottom + top) / 2 + 0.15, 0.15], [0.34, top - bottom + 0.5, 0.2], PLINTH);
  }
  plane.part([start + 0.3, (bottom + top) / 2 + 0.15, 0.16], [0.5, top - bottom + 0.5, 0.2], PLINTH);
  drawAwning(work, plane, {
    from: start - 0.3,
    to: end - 0.6,
    up: eave - 7.15,
    out: 2.2,
    drop: 0.4,
    color: AWNING,
  });
  plane.text('Seegerhaus', [start + 9.9, eave - 3.6, 0.09], 0.56, GOLD, {
    font: 'bold $ Georgia',
    spacing: 2,
  });
  drawRow(plane, [end, plane.length / 2], {
    wall: white,
    count: 4,
    shutter: 0xa9afa3,
    dormers: 3,
    doors: [1],
    shut: [2],
    pipe: end + 0.05,
    hasGroundShutters: true,
  });
  return end;
}

/** Seegerhaus, Oberer Graben 2 */
export function drawSeegerHouse(
  work: GrabenWork,
  [cream, white]: readonly [MeshStandardMaterial, MeshStandardMaterial],
): SeegerWalls {
  const id = work.content.houses.seeger;
  const east = nearestWall(work, id, -242.1, -140.7);
  const north = nearestWall(work, id, -257.4, -139.2);
  const eave = Math.max(east.eave, north.eave);
  east.eave = north.eave = eave;
  drawEntrance(work, east, cream);
  const cafeEnd = drawStreetSide(work, north, [cream, white]);
  const back = nearestWall(work, id, -251.6, -128.5);
  back.eave = eave;
  drawRow(back, [-back.length / 2, back.length / 2], {
    wall: cream,
    count: 10,
    shutter: SHUTTER,
    dormers: 6,
    doors: [2, 7],
    shut: [4, 13, 18],
    pipe: back.length / 2 - 16.9,
    hasGroundShutters: true,
  });
  return { east, north, cafeEnd };
}
