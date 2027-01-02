import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import type { CityBatch } from '../../building-kit/city-batch';
import { drawWallPicture } from '../../building-kit/picture-area';
import type { SignSheet } from '../../building-kit/sign-sheet';
import type { Context } from '../../rendering/canvas-texture';
import { MIN_SHOP_LENGTH } from './ground-floors';
import { frameOf, type NeumarktWall } from './walls';

const STEEL = '#8f9698';
type Board = NeumarktContent['advertisingBoards'][number];
type Cell = Board['cells'][number];

interface Spot {
  along: number;
  frame: ReturnType<typeof frameOf>;
  halfLength: number;
}

/** The nearest wall of the ground floor, `along` is the place on it from its middle */
function findWall(batch: CityBatch, walls: NeumarktWall[], { x, z }: { x: number; z: number }): Spot | null {
  const candidates = walls
    .filter((wall) => wall.isOnGround && wall.length > MIN_SHOP_LENGTH)
    .map((wall) => {
      const ux = (wall.x2 - wall.x1) / wall.length;
      const uz = (wall.z2 - wall.z1) / wall.length;
      const along = Math.max(0, Math.min(wall.length, (x - wall.x1) * ux + (z - wall.z1) * uz));
      return {
        wall,
        along: along - wall.length / 2,
        distance: Math.hypot(wall.x1 + ux * along - x, wall.z1 + uz * along - z),
      };
    });
  const [best] = candidates.sort((first, second) => first.distance - second.distance);
  if (!best) return null;
  return {
    along: best.along,
    frame: frameOf(batch, best.wall, 0, best.wall.eaves),
    halfLength: best.wall.length / 2,
  };
}

/** Keeps a sign of this width inside its wall */
function clampAlong({ along, halfLength }: Spot, width: number): number {
  const limit = Math.max(0, halfLength - width / 2);
  return Math.max(-limit, Math.min(limit, along));
}

/** Letters on the cladding. height: metres above sea level of the survey */
export function drawLetters(
  batch: CityBatch,
  sheet: SignSheet,
  walls: NeumarktWall[],
  letters: NeumarktContent['letters'][number],
): void {
  const spot = findWall(batch, walls, letters);
  if (!spot) return;
  const along = clampAlong(spot, letters.width);
  const area = sheet.addText({
    text: letters.text,
    color: null,
    textColor: letters.color,
    font: letters.font,
    width: letters.width,
    height: letters.letterHeight,
  });
  drawWallPicture(
    spot.frame,
    { material: sheet.material, area },
    [along, letters.height, 0.24],
    [letters.width, letters.letterHeight],
  );
}

const fontOf = (cell: Cell, lineHeight: number): string =>
  (cell.font === 'serif' ? 'bold ' : cell.font === 'script' ? 'italic bold ' : 'bold ') +
  String(Math.round(lineHeight * cell.size)) +
  'px ' +
  (cell.font === 'sans' ? 'Arial' : 'Georgia');

function paintBoard(context: Context, [width, height]: [number, number], cells: readonly Cell[]): void {
  for (const cell of cells) {
    const x = cell.x * width;
    const y = cell.y * height;
    const cellWidth = cell.width * width;
    const cellHeight = cell.height * height;
    context.fillStyle = cell.color;
    context.fillRect(x, y, cellWidth, cellHeight);
    const lines = cell.text.split('\n');
    const lineHeight = cellHeight / lines.length;
    context.fillStyle = cell.textColor;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = fontOf(cell, lineHeight);
    lines.forEach((line, index) => {
      context.fillText(line, x + cellWidth / 2, y + (index + 0.53) * lineHeight, cellWidth * 0.9);
    });
  }
}

/** Advertising board in a steel frame on the cladding */
export function drawAdvertisingBoard(
  batch: CityBatch,
  sheet: SignSheet,
  walls: NeumarktWall[],
  [board, index]: [Board, number],
): void {
  const spot = findWall(batch, walls, board);
  if (!spot) return;
  const along = clampAlong(spot, board.width);
  const area = sheet.add(
    'board' + String(index),
    [board.width, board.boardHeight],
    (context, width, height) => {
      paintBoard(context, [width, height], board.cells);
    },
  );
  spot.frame.block([along, board.height, 0.4], [board.width + 0.16, board.boardHeight + 0.16, 0.38], STEEL);
  drawWallPicture(
    spot.frame,
    { material: sheet.material, area },
    [along, board.height, 0.415],
    [board.width, board.boardHeight],
  );
}
