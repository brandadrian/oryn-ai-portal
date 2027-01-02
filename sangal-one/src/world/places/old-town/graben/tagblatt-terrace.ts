import type { Position } from '../../../../shared/geometry';
import { drawHedge, drawLowWall, drawPot, drawSunshade, drawTable } from './garden';
import { paintDeck } from './paint';
import type { Plane } from './plane';
import type { TagblattWalls } from './tagblatt';
import type { GrabenWork } from './work';

const SOUTH_DEPTH = 5.6;
const EAST_DEPTH = 3.7;
const DARK = 0x43484b;
const POSTS = [
  [-222.2, -74.8],
  [-214.8, -78.8],
] as const;

/** Wooden deck, granite walls and steps */
function drawDeck(work: GrabenWork, { south, east }: TagblattWalls): void {
  const { tools, batch } = work.site;
  const deck = paintDeck(tools.random);
  const halfSouth = south.length / 2;
  const halfEast = east.length / 2;
  south.ground(deck, [-halfSouth + 0.4, halfSouth], [0, SOUTH_DEPTH]);
  east.ground(deck, [-halfEast, halfEast - 0.6], [0, EAST_DEPTH]);
  const lift = ([x, z]: readonly [number, number]): Position => [x, 0.02, z];
  batch.triangle(
    deck,
    [
      lift(south.at(halfSouth, 0)),
      lift(south.at(halfSouth, SOUTH_DEPTH)),
      lift(east.at(-halfEast, EAST_DEPTH)),
    ],
    [0, 0, 3, 0, 3, 3],
  );
  const first = south.at(halfSouth - 0.2, SOUTH_DEPTH);
  const second = east.at(-halfEast + 0.4, EAST_DEPTH);
  const look = { height: 0.8 };
  drawLowWall(work, south.at(-halfSouth + 0.4, SOUTH_DEPTH), south.at(-0.4, SOUTH_DEPTH), look);
  drawLowWall(work, south.at(2.1, SOUTH_DEPTH), first, look);
  drawLowWall(work, first, second, look);
  drawLowWall(work, second, east.at(0.6, EAST_DEPTH), look);
  drawLowWall(work, east.at(2.4, EAST_DEPTH), east.at(halfEast - 0.6, EAST_DEPTH), look);
  drawLowWall(work, south.at(-halfSouth + 0.4, SOUTH_DEPTH), south.at(-halfSouth + 0.4, 0.6), look);
  for (let i = 0; i < 3; i++)
    south.box(
      [0.85, 0.05 + 0.03 * (2 - i), SOUTH_DEPTH + 0.3 + i * 0.3],
      [2.6, 0.1, 0.3],
      i % 2 ? 0xa9a59d : 0xb7b3ab,
    );
  drawHedge(work, south.at(-halfSouth + 0.4, SOUTH_DEPTH - 1.1), south.at(-halfSouth + 0.4, 1), {
    height: 1.35,
    width: 0.6,
    isSolid: false,
  });
}

const isAtPost = (south: Plane, along: number, out: number): boolean =>
  POSTS.some(
    (post) => Math.hypot(south.at(along, out)[0] - post[0], south.at(along, out)[1] - post[1]) < 1.1,
  );

function drawTables(work: GrabenWork, { south, east }: TagblattWalls): void {
  let count = 0;
  for (const along of [-7.4, -5.5, -3.4, -1.5, 2.9, 4.9, 6.9, 8.2])
    for (const out of [1.15, 2.75, 4.5]) {
      if ((along > -2 && along < 2.6 && out > 3) || isAtPost(south, along, out)) continue;
      drawTable(work, south.at(along, out), count * 1.3, 2 + Number(count++ % 3 === 0), { color: DARK });
    }
  for (const along of [-4.9, -2.9, -0.8, 3.3]) {
    drawTable(work, east.at(along, 1.1), count++ * 1.1, 2, { color: DARK });
    if (along !== -0.8) drawTable(work, east.at(along, 2.7), count * 1.7, 2, { color: DARK });
  }
}

/** Grey wicker chairs with sunshades, half open and half closed */
function drawShades(work: GrabenWork, { south, east }: TagblattWalls): void {
  const { batch, tools } = work.site;
  for (const [plane, along, out, isOpen] of [
    [south, -6.5, 3.6, true],
    [south, -3, 3.9, false],
    [south, 3.9, 3.7, true],
    [south, 7, 3.6, false],
    [east, -3.9, 2, true],
    [east, 2.6, 2.1, false],
  ] as const) {
    const [x, z] = plane.at(along, out);
    if (isOpen) drawSunshade(work, [x, z], { width: 2.9, color: 0xd6d2c6, angle: plane.turn, height: 2.45 });
    else {
      batch.box([x, 1.4, z], [0.05, 2.8, 0.05], 0x8d8f8c, 0, tools.shapes.cylinder);
      batch.box([x, 1.9, z], [0.34, 1.7, 0.34], 0xd6d2c6, 0, tools.shapes.cone);
      batch.box([x, 0.06, z], [0.5, 0.12, 0.5], 0x6c6a66);
    }
    tools.addObstacle({ x, z }, 0.25);
  }
}

function drawMenuBoard(south: Plane): void {
  const foot = south.foot(1.9, 4.5);
  south.part([2, foot + 0.62, 3.9], [0.66, 1.1, 0.07], 0x22272a);
  south.part([2, foot + 0.64, 3.92], [0.56, 0.92, 0.07], 0x1f5d5c);
  south.text('news', [2, foot + 0.85, 3.97], 0.16, '#f4f1e6', { font: 'bold $ Arial' });
  south.text('Hüt: Mittagsmenü', [2, foot + 0.52, 3.97], 0.055, '#f4f1e6');
  south.stop(2, 3.9, 0.3);
}

/** Terrace of the News: deck, walls, tables, sunshades, plants and the menu board */
export function drawTagblattTerrace(work: GrabenWork, walls: TagblattWalls): void {
  drawDeck(work, walls);
  drawTables(work, walls);
  drawShades(work, walls);
  const { south } = walls;
  drawPot(work, south.at(-0.9, SOUTH_DEPTH - 0.5), 1.5);
  drawPot(work, south.at(2.5, SOUTH_DEPTH - 0.5), 1.5);
  drawPot(work, south.at(-0.55, 0.7), 1.6);
  drawPot(work, south.at(2.2, 0.7), 1.6);
  drawMenuBoard(south);
}
