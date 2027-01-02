import type { Position } from '../../../../shared/geometry';
import { createSurface } from '../../../rendering/materials';
import { drawHedge, drawPot, drawTable } from './garden';
import { paintSlabs } from './paint';
import type { Plane } from './plane';
import type { SeegerWalls } from './seeger';
import type { GrabenWork } from './work';

const EAST_DEPTH = 4.9;
const NORTH_DEPTH = 2.95;
const LOOK = { color: 0x3a3f40, reach: 0.7, top: 0xded9cd } as const;

/** Granite post with a pointed top */
function drawPost(
  { site, shapes }: GrabenWork,
  [x, z]: readonly [number, number],
  angle: number,
  height = 1.12,
): void {
  site.batch.box([x, height / 2 - 0.1, z], [0.3, height + 0.2, 0.3], 0x9b9488, angle);
  site.batch.box([x, height + 0.14, z], [0.27, 0.3, 0.27], 0x9b9488, angle, shapes.tip);
  site.batch.box([x, height - 0.06, z], [0.35, 0.07, 0.35], 0xa8a195, angle);
  site.tools.addObstacle({ x, z }, 0.26);
}

/** White picket fence between two posts */
function drawFence(
  work: GrabenWork,
  from: readonly [number, number],
  to: readonly [number, number],
  hasEndPost = true,
): void {
  const { batch, tools } = work.site;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const count = Math.max(1, Math.round(length / 2.35));
  const angle = Math.atan2(from[1] - to[1], to[0] - from[0]);
  const at = (step: number): [number, number] => [
    from[0] + ((to[0] - from[0]) * step) / count,
    from[1] + ((to[1] - from[1]) * step) / count,
  ];
  for (let i = 0; i <= count; i++) if (i < count || hasEndPost) drawPost(work, at(i), angle);
  for (let i = 0; i < count; i++) {
    const [x, z] = at(i + 0.5);
    const [first, second] = [at(i), at(i + 1)];
    batch.part('zaun', [x, tools.groundAt(x, z) + 0.14, z], [length / count - 0.32, 1, 1], [angle, 0]);
    batch.box([x, 0.05, z], [length / count - 0.3, 0.22, 0.3], 0xa19a8d, angle);
    for (let step = 0; step < 4; step++)
      tools.addObstacle(
        {
          x: first[0] + ((second[0] - first[0]) * (step + 0.5)) / 4,
          z: first[1] + ((second[1] - first[1]) * (step + 0.5)) / 4,
        },
        0.32,
      );
  }
}

/** Slabs of the terrace with the corner between the two sides */
function drawSlabs(work: GrabenWork, { east, north, cafeEnd }: SeegerWalls): void {
  const { tools, batch } = work.site;
  const slabs = paintSlabs(tools.random);
  const carpet = createSurface(null, 0x1d4a3d);
  carpet.userData.ground = true;
  carpet.polygonOffset = true;
  carpet.polygonOffsetFactor = carpet.polygonOffsetUnits = -6;
  const half = east.length / 2;
  const start = -north.length / 2;
  east.ground(slabs, [-half, half], [0, EAST_DEPTH]);
  north.ground(slabs, [start - 0.2, cafeEnd], [0, NORTH_DEPTH]);
  const lift = ([x, z]: readonly [number, number]): Position => [x, 0.02, z];
  batch.triangle(
    slabs,
    [lift(east.at(half, 0)), lift(east.at(half, EAST_DEPTH)), lift(north.at(start, NORTH_DEPTH))],
    [0, 0, 2, 0, 2, 2],
  );
  drawFences(work, { east, north, cafeEnd });
  east.ground(carpet, [-0.95, 0.95], [0.3, EAST_DEPTH + 0.05]);
  east.box([0, 0.04, EAST_DEPTH + 0.15], [2.3, 0.14, 0.5], 0xb0a99c);
}

function drawFences(work: GrabenWork, { east, north, cafeEnd }: SeegerWalls): void {
  const half = east.length / 2;
  const start = -north.length / 2;
  const first = east.at(half, EAST_DEPTH - 0.9);
  const second = north.at(start + 0.6, NORTH_DEPTH);
  drawFence(work, east.at(-half, EAST_DEPTH), east.at(-1.25, EAST_DEPTH));
  drawFence(work, east.at(1.25, EAST_DEPTH), first);
  drawFence(work, first, second, false);
  drawFence(work, second, north.at(cafeEnd, NORTH_DEPTH));
  drawFence(work, north.at(cafeEnd, NORTH_DEPTH), north.at(cafeEnd, 0.5), false);
  drawFence(work, east.at(-half, EAST_DEPTH), east.at(-half, 0.4), false);
}

function drawWelcomeBoard(east: Plane): void {
  const foot = east.foot(3.2, 3.5);
  east.part([3.2, foot + 1.15, 3.6], [0.95, 1.5, 0.07], 0x1f463a);
  east.part([3.2, foot + 1.15, 3.64], [0.74, 1.22, 0.05], 0xeae8dc);
  east.part([3.2, foot + 1.2, 3.66], [0.6, 0.9, 0.04], 0x2a5a49);
  east.text('SEEGER', [3.2, foot + 1.42, 3.685], 0.11, '#f2ead4', { font: '$ Georgia' });
  east.text('Willkommen', [3.2, foot + 1.05, 3.685], 0.1, '#f2ead4', { font: '$ Georgia' });
  for (const side of [-0.35, 0.35]) east.part([3.2 + side, foot + 0.25, 3.56], [0.05, 0.5, 0.05], 0x1b1d1d);
  east.stop(3.2, 3.5, 0.35);
}

/** Tables, plants in tubs, lamps and the welcome board */
function drawFurniture(work: GrabenWork, { east, north }: SeegerWalls): void {
  const start = -north.length / 2;
  for (const along of [-4.9, -2.9, 2.9, 4.9])
    for (const out of [1.15, 3.4])
      if (!(along === 2.9 && out > 3))
        drawTable(work, east.at(along, out), along + out, out > 3 ? 3 : 2, LOOK);
  for (let i = 0; i < 7; i++)
    drawTable(work, north.at(start + 1.7 + i * 2.25, 1.75), i * 0.8, 2 + (i % 2), LOOK);
  for (const along of [-1.55, 1.55]) {
    drawPot(work, east.at(along, 3.95), 2);
    drawPot(work, east.at(along * 0.95, 0.65), 1.9);
    east.box([along * 0.83, 0.22, 2.4], [0.2, 0.44, 0.2], 0x2c2f2f);
    east.box([along * 0.83, 0.2, 2.4], [0.13, 0.3, 0.21], 0xffe6b4);
  }
  drawPot(work, east.at(-5.4, 4.1), 1.5);
  drawPot(work, east.at(5.1, 3.6), 1.5);
  drawWelcomeBoard(east);
}

/** Terrace of the Seeger house: granite posts with a white fence, carpet, tables and front garden */
export function drawSeegerTerrace(work: GrabenWork, walls: SeegerWalls): void {
  drawSlabs(work, walls);
  drawFurniture(work, walls);
  const { north, cafeEnd } = walls;
  drawHedge(work, north.at(cafeEnd + 0.8, NORTH_DEPTH - 0.4), north.at(cafeEnd + 4.2, NORTH_DEPTH - 0.4), {
    height: 1.2,
  });
  drawHedge(
    work,
    north.at(cafeEnd + 6.6, NORTH_DEPTH - 0.4),
    north.at(north.length / 2 - 0.4, NORTH_DEPTH - 0.4),
    { height: 1.2 },
  );
}
