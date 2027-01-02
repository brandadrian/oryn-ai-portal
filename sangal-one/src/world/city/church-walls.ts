import { CircleGeometry, type Material, type Object3D } from 'three';
import type { CityBatch } from '../building-kit/city-batch';
import { drawChurchWindow } from '../building-kit/church-window';
import { WallFrame, type WallLine } from '../building-kit/wall-frame';
import { addMesh } from '../rendering/meshes';

const LEDGE_COLOR = 0xd9ccae;
const PILLAR_COLOR = 0xcdbf9f;
const PLINTH_COLOR = 0xb5a688;
/** A wall that is this high and narrow belongs to a tower */
const TOWER = { lowest: 30, widest: 13 };
const WINDOW_EVERY_M = 5.6;
const WINDOW_OUT_M = 0.03;

export interface ChurchWall extends WallLine {
  /** Stands on a lower part, so it has no plinth */
  isRaised?: boolean;
}
export interface ClockPlace {
  parent: Object3D;
  face: Material;
}

/** Side of a church: a high window in every field, on towers one above the other with a clock at the top. */
export function drawChurchWall(batch: CityBatch, wall: ChurchWall, clock: ClockPlace): void {
  const frame = new WallFrame(batch, wall);
  const { length, height } = frame;
  if (length < 2.6 || height < 4) return;
  if (height > TOWER.lowest && length < TOWER.widest) {
    drawTowerWall(frame, clock);
    return;
  }
  const fields = Math.max(1, Math.round(length / WINDOW_EVERY_M));
  const width = length / fields;
  if (width > 2.4)
    for (let field = 0; field < fields; field++)
      drawChurchWindow(
        batch,
        frame.at((field + 0.5) * width - length / 2, height * 0.52, WINDOW_OUT_M),
        frame.turn,
        [Math.min(2.1, width * 0.4), Math.min(9, height * 0.5)],
      );
  if (length > 5)
    for (let edge = 0; edge <= fields; edge++) {
      const along = Math.max(-length / 2 + 0.3, Math.min(length / 2 - 0.3, edge * width - length / 2));
      frame.part('part', [along, height / 2 - 0.3, 0.1], [0.6, height + 0.6, 0.3], PILLAR_COLOR);
    }
  frame.part('part', [0, height - 0.3, 0.16], [length + 0.1, 0.6, 0.5], LEDGE_COLOR);
  if (!wall.isRaised) frame.part('part', [0, 0.2, 0.1], [length, 1.2, 0.34], PLINTH_COLOR);
}

function drawTowerWall(frame: WallFrame, { parent, face }: ClockPlace): void {
  const { batch, length, height, turn } = frame;
  const size = [Math.min(2, length * 0.3), Math.min(7, height * 0.13)] as const;
  for (const share of [0.16, 0.38, 0.84])
    drawChurchWindow(batch, frame.at(0, height * share, WINDOW_OUT_M), turn, size);
  if (length > 5) {
    const disc = new CircleGeometry(Math.min(1.7, length * 0.25), 40);
    addMesh(parent, disc, face, frame.at(0, height * 0.64, 0.12)).rotation.y = turn;
  }
  for (const share of [0.27, 0.55, 0.74])
    frame.part('part', [0, height * share, 0.1], [length + 0.2, 0.45, 0.4], LEDGE_COLOR);
}
