import type { GroundContent, YoungTreeContent } from '../../../content/schemas/landmarks';
import type { Context } from '../../rendering/canvas-texture';
import type { DistrictTile } from '../place-kit/district-tile';

const CM = 100;
/** A tree at the very edge would stand in two tiles */
const TREE_REACH_M = 99;
const trunkRadius = (heightM: number): number => (0.16 + heightM * 0.017) * 0.8;

/** Areas and paths of the landmarks, in metres from the middle of the tile */
export function paintGrounds(tile: DistrictTile, context: Context, grounds: readonly GroundContent[]): void {
  context.save();
  context.lineJoin = context.lineCap = 'round';
  for (const { color, widthM, points } of grounds) {
    context.beginPath();
    for (const [x, z] of points) context.lineTo(x - tile.cx, z - tile.cz);
    if (widthM) {
      context.strokeStyle = color;
      context.lineWidth = widthM;
      context.stroke();
    } else {
      context.fillStyle = color;
      context.closePath();
      context.fill();
    }
  }
  context.restore();
}

/** Trees that the survey does not know yet */
export function plantYoungTrees(
  tile: Pick<DistrictTile, 'cx' | 'cz' | 'trees' | 'trunks'>,
  trees: readonly YoungTreeContent[],
): void {
  for (const { x, z, heightM, crownM } of trees) {
    const [alongX, alongZ] = [x - tile.cx, z - tile.cz];
    if (Math.max(Math.abs(alongX), Math.abs(alongZ)) > TREE_REACH_M) continue;
    tile.trees.push([alongX * CM, alongZ * CM, heightM * CM, crownM * CM]);
    tile.trunks.push([x, z, trunkRadius(heightM)]);
  }
}
