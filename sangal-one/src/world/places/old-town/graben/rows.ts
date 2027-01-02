import { Color, type MeshStandardMaterial } from 'three';
import type { RowWall, StreetRow } from '../../../../content/schemas/graben';
import { drawHedge, drawLowWall } from './garden';
import type { Plane } from './plane';
import { drawRow } from './row';
import { drawOtherWalls, nearestWall, type GrabenWork } from './work';

export const toHex = (color: string): number => new Color(color).getHex();

/** What the content says about a wall, in the words of drawRow */
export const rowDetails = ({ doors, shut, balcony, pipe, dormers, axes }: RowWall) => ({
  count: axes,
  dormers,
  ...(doors && { doors }),
  ...(shut && { shut }),
  ...(balcony !== undefined && { balcony }),
  ...(pipe !== undefined && { pipe }),
});

function drawStreetRow(
  work: GrabenWork,
  row: StreetRow,
  walls: { white: MeshStandardMaterial; cream: MeshStandardMaterial },
): void {
  const plane = nearestWall(work, work.content.houses.seeger, row.x, row.z);
  const { length, base } = plane;
  drawRow(plane, [-length / 2, length / 2], {
    wall: walls[row.wall],
    shutter: toHex(row.shutter),
    hasGroundShutters: true,
    pipe: length / 2 - 0.05,
    ...rowDetails(row),
  });
  if (row.sign === undefined) return;
  plane.part([0, base + 3.9, 0.1], [3.4, 0.5, 0.06], 0x1d2f55);
  plane.text(row.sign, [0, base + 3.9, 0.145], 0.3, '#f3efe4', { font: '$ Georgia' });
}

/** The other houses of the row at Bahnhofstrasse */
export function drawStreetRows(
  work: GrabenWork,
  walls: { white: MeshStandardMaterial; cream: MeshStandardMaterial },
): void {
  for (const row of work.content.streetRows) drawStreetRow(work, row, walls);
  drawOtherWalls(work, work.content.houses.seeger, walls.white);
}

/** Front garden with wall and hedge at the Graben */
function drawFrontGarden(work: GrabenWork, plane: Plane, row: RowWall): void {
  const depth = 2.6;
  const from = -plane.length / 2;
  const door = from + (((row.doors?.[0] ?? 0) + 0.5) * plane.length) / 6;
  const to = plane.length / 2;
  for (const [left, right] of [
    [from + 0.2, door - 1.1],
    [door + 1.1, to - 0.2],
  ] as const)
    if (right - left > 1) {
      drawLowWall(work, plane.at(left, depth), plane.at(right, depth), { height: 0.45 });
      drawHedge(work, plane.at(left + 0.2, depth - 0.6), plane.at(right - 0.2, depth - 0.6), {
        height: 0.95,
        width: 0.55,
        isSolid: false,
      });
    }
  plane.part([door, plane.base + 2.3, 0.16], [0.5, 0.34, 0.04], 0xe7e5df);
  plane.text(row.x > -228 ? '6' : '4', [door, plane.base + 2.3, 0.19], 0.2, '#2b3337');
}

/** Oberer Graben 4 and 6 */
export function drawGrabenRows(work: GrabenWork, white: MeshStandardMaterial): void {
  const id = work.content.houses.rows;
  for (const row of work.content.grabenRows) {
    const plane = nearestWall(work, id, row.x, row.z);
    drawRow(plane, [-plane.length / 2, plane.length / 2], {
      wall: white,
      shutter: 0x66736a,
      hasGroundShutters: row.axes > 2,
      stone: 0xaeb0a8,
      ...rowDetails(row),
    });
    if (row.axes === 6) drawFrontGarden(work, plane, row);
  }
  drawOtherWalls(work, id, white);
}
