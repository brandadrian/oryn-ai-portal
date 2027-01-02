import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import type { Context } from '../../rendering/canvas-texture';
import type { MeasuredTile } from '../measured-tile';

const YELLOW = '#e9c01f';
const JOINT_M = 0.07;
const REACH_M = 90;
const TOOTH_M = 3;
const TREE_REACH_M = 0.6;

/** The small trees in the bowls are lower than the survey guesses */
export function lowerTrees(
  tile: MeasuredTile,
  { height, width, positions }: NeumarktContent['loweredTrees'],
): void {
  for (const tree of tile.trees) {
    const x = tile.cx + (tree[0] ?? 0) / 100;
    const z = tile.cz + (tree[1] ?? 0) / 100;
    if (!positions.some(([treeX, treeZ]) => Math.hypot(treeX - x, treeZ - z) < TREE_REACH_M)) continue;
    tree[2] = height * 100;
    tree[3] = Math.min(tree[3] ?? 0, width * 100);
  }
}

/** Painted ground, in metres from the middle of the tile */
function fillGround(
  tile: MeasuredTile,
  context: Context,
  { outline, color }: { outline: readonly (readonly number[])[]; color: string },
): void {
  context.beginPath();
  for (const [x = 0, z = 0] of outline) context.lineTo(x - tile.cx, z - tile.cz);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function paintSquare(tile: MeasuredTile, context: Context, paving: NeumarktContent['paving']): void {
  const { outline, jointColor, slabSize, slabAngle } = paving;
  const [startX = 0, startZ = 0] = outline[0] ?? [];
  context.save();
  fillGround(tile, context, paving);
  context.clip();
  context.translate(startX - tile.cx, startZ - tile.cz);
  context.rotate(-slabAngle);
  context.fillStyle = jointColor;
  for (let line = -REACH_M; line < REACH_M; line += slabSize) {
    context.fillRect(line, -REACH_M, JOINT_M, 2 * REACH_M);
    context.fillRect(-REACH_M, line, 2 * REACH_M, JOINT_M);
  }
  context.restore();
}

/** Yellow zigzag line of a bus stop */
function paintBusStop(
  tile: MeasuredTile,
  context: Context,
  { from, to, width }: NeumarktContent['busStopMarks'][number],
): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const teeth = Math.round(length / TOOTH_M);
  context.save();
  context.translate(from[0] - tile.cx, from[1] - tile.cz);
  context.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
  context.strokeStyle = YELLOW;
  context.lineWidth = 0.16;
  context.setLineDash([]);
  context.strokeRect(0, -width / 2, length, width);
  context.beginPath();
  for (let tooth = 0; tooth <= teeth; tooth++)
    context.lineTo((tooth * length) / teeth, tooth % 2 ? width / 2 : -width / 2);
  context.stroke();
  context.restore();
}

/** First below the streets: no lawn between the buildings. Then above them: slabs and bus stops */
export function paintNeumarktGround(
  tile: MeasuredTile,
  context: Context,
  isAboveStreets: boolean,
  place: NeumarktContent,
): void {
  if (!isAboveStreets) {
    fillGround(tile, context, place.paving.surroundings);
    return;
  }
  paintSquare(tile, context, place.paving);
  for (const stop of place.busStopMarks) paintBusStop(tile, context, stop);
}
