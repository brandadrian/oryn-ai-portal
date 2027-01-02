import type { Group } from 'three';
import type { Pen } from './pen';
import type { RailScene, RailTile } from './rail-scene';

/** What is being built: the group and the collectors of faces */
export interface Batch {
  group: Group;
  iron: Pen;
  inlay: Pen;
  bedPositions: number[];
  bedUvs: number[];
  /** Tile or null for the part at the edge of the old town */
  tile: RailTile | null;
  heightAt: (x: number, z: number) => number;
}

/** A mast is a tree trunk for the tile, or an obstacle for the part at the edge of the old town. */
export function addMast(scene: RailScene, batch: Batch, x: number, z: number): void {
  if (batch.tile) batch.tile.trunks.push([x, z, 0.18]);
  else scene.world.addObstacle(x, z, 0.18);
}

/** True inside a building of the tile */
export function isSolid(scene: RailScene, batch: Batch, x: number, z: number): boolean {
  const { tile } = batch;
  if (!tile) return false;
  return tile.solids.some(
    (box) =>
      x > (box[0] ?? 0) &&
      x < (box[1] ?? 0) &&
      z > (box[2] ?? 0) &&
      z < (box[3] ?? 0) &&
      scene.world.inRing(box[4] ?? 0, x, z),
  );
}

/** The second track where the two tracks fall together is not drawn */
export const isHidden = (scene: RailScene, direction: number, index: number): boolean =>
  direction === 1 && scene.single[1][index] === 1;
