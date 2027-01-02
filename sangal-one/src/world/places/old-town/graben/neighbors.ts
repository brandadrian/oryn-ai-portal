import type { MeshStandardMaterial } from 'three';
import type { Neighbor } from '../../../../content/schemas/graben';
import { drawHedge, drawLowWall } from './garden';
import type { Plane } from './plane';
import { drawRow } from './row';
import { rowDetails, toHex } from './rows';
import { drawOtherWalls, nearestWall, type GrabenWork } from './work';

/** Garden walls, hedges and steps with rails in front of the door */
function drawForecourt(work: GrabenWork, plane: Plane, { doors, axes }: Neighbor): void {
  const { batch, tools } = work.site;
  const depth = 4.4;
  const from = -plane.length / 2;
  const door = from + (((doors?.[0] ?? 0) + 0.5) * plane.length) / axes;
  const to = plane.length / 2;
  for (const [left, right] of [
    [from, door - 1.3],
    [door + 1.3, to],
  ] as const) {
    drawLowWall(work, plane.at(left, depth), plane.at(right, depth), { height: 0.6, color: 0x9c9b96 });
    drawHedge(work, plane.at(left + 0.3, depth - 0.7), plane.at(right - 0.2, depth - 0.7), {
      height: 1.05,
      width: 0.6,
      isSolid: false,
    });
    for (let along = left + 1.2; along < right - 1; along += 2.2) {
      const [x, z] = plane.at(along, 1.7);
      batch.box([x, 0.42, z], [0.9, 0.9, 0.9], 0x3c5e30, along, tools.shapes.ball);
    }
  }
  // Steps with rails of chrome steel
  for (const side of [-1.15, 1.15])
    for (let step = 0; step < 2; step++) {
      const up = plane.foot(door, 2) + 0.95;
      plane.part([door + side, up - 0.05, 2.65], [0.045, 0.045, 2.5], 0xb9bdbd);
      plane.part([door + side, up - 0.5, 1.5 + step * 2.3], [0.045, 0.95, 0.045], 0xb9bdbd);
    }
}

/** Coloured arches around the door */
function drawRainbow(plane: Plane, door: number): void {
  [0xd9c33a, 0x6fa7b8, 0xe0e0d8, 0x7fae6a, 0xd9c33a].forEach((color, step) => {
    const radius = 1.45 - 0.1 * step;
    const out = 0.7 + 0.62 * step;
    const up = plane.base + 1.55;
    for (let i = 0; i < 9; i++) {
      const first = (Math.PI * i) / 9;
      const second = (Math.PI * (i + 1)) / 9;
      plane.part(
        [
          door + (radius * (Math.cos(first) + Math.cos(second))) / 2,
          up + (radius * (Math.sin(first) + Math.sin(second))) / 2,
          out,
        ],
        [
          0.05,
          Math.hypot(
            radius * (Math.cos(second) - Math.cos(first)),
            radius * (Math.sin(second) - Math.sin(first)),
          ) + 0.02,
          0.05,
        ],
        color,
        'part',
        (first + second) / 2,
      );
    }
    for (const side of [-1, 1])
      plane.part([door + side * radius, plane.base + 0.7, out], [0.05, 1.75, 0.05], color);
  });
}

function drawNeighbor(work: GrabenWork, neighbor: Neighbor, wall: MeshStandardMaterial): void {
  const plane = nearestWall(work, neighbor.houseId, neighbor.x, neighbor.z);
  drawRow(plane, [-plane.length / 2, plane.length / 2], {
    wall,
    stone: 0xa7a8a4,
    hasGroundShutters: true,
    shutter: neighbor.shutter === null ? null : toHex(neighbor.shutter),
    ...rowDetails(neighbor),
  });
  if (neighbor.z <= -73) return;
  drawForecourt(work, plane, neighbor);
  drawDecoration(plane, neighbor);
}

/** Decoration that only one of the two houses has */
function drawDecoration(plane: Plane, { houseId, doors, axes }: Neighbor): void {
  const door = -plane.length / 2 + (((doors?.[0] ?? 0) + 0.5) * plane.length) / axes;
  if (houseId.endsWith('919')) drawRainbow(plane, door);
  if (!houseId.endsWith('918')) return;
  plane.part([3, plane.base + 3.95, 0.1], [2.2, 0.5, 0.06], 0x33414c);
  plane.text('S Blue', [3, plane.base + 3.95, 0.145], 0.32, '#f2efe6');
}

/** Neighbouring houses: without shutters with arches, then grey shutters with an iron balcony */
export function drawNeighbors(work: GrabenWork, wall: MeshStandardMaterial): void {
  for (const neighbor of work.content.neighbors) drawNeighbor(work, neighbor, wall);
  for (const id of new Set(work.content.neighbors.map(({ houseId }) => houseId)))
    drawOtherWalls(work, id, wall);
}
