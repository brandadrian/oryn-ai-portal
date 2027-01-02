import { DoubleSide, MeshBasicMaterial } from 'three';
import type { CampusStage } from '../../../content/schemas/campus-people';
import { SCREEN_FOOT_M, stageFrame, stageTurn, type Spot } from '../../../domain/people/seminar-stage';
import type { CityBatch } from '../../building-kit/city-batch';
import type { Size } from '../../building-kit/shape-builder';
import { paintTexture } from '../../rendering/canvas-texture';

/** Metres from a piece of furniture: along the building, up, across. */
type Offset = readonly [along: number, up: number, across: number];
type DrawPart = (offset: Offset, size: Size, color: number, turn?: number) => void;

const WOOD = 0xa9774c;
const BLACK = 0x26292c;
const METAL = 0x50565a;
const SIDES = [-1, 1] as const;

/** What a projector without a computer shows. */
export function createNoSignalScreen({ title, input }: CampusStage['screenText']): MeshBasicMaterial {
  const map = paintTexture(512, 320, (context, fill) => {
    fill(0, 0, 512, 320, '#1b4fb0');
    context.fillStyle = '#fff';
    context.textAlign = 'center';
    context.font = 'bold 54px Arial';
    context.fillText(title, 256, 165);
    context.font = '20px Arial';
    context.fillText(input, 256, 205);
    context.strokeStyle = '#ffffff88';
    context.lineWidth = 3;
    context.strokeRect(14, 14, 484, 292);
  });
  return new MeshBasicMaterial({ side: DoubleSide, map });
}

function drawLectern(draw: DrawPart): void {
  draw([0, 0.52, 0], [0.5, 1.04, 0.34], WOOD);
  draw([0, 0.03, 0], [0.66, 0.06, 0.5], 0x7c5535);
  draw([0, 1.1, -0.03], [0.68, 0.05, 0.46], 0xc08f60);
  // Notes and microphone
  draw([0.1, 1.15, -0.05], [0.22, 0.012, 0.3], 0xfbfaf5);
  draw([-0.26, 1.28, 0.05], [0.018, 0.34, 0.018], BLACK, 0.2);
  draw([-0.26, 1.46, -0.01], [0.04, 0.05, 0.09], BLACK);
}

function drawScreen(draw: DrawPart): void {
  draw([0, 2.35, 0], [2.75, 1.75, 0.05], 0x22262a);
  draw([0, 3.26, 0], [2.9, 0.09, 0.12], 0x3a3f43);
  for (const side of SIDES) {
    draw([side * SCREEN_FOOT_M, 0.75, 0], [0.05, 1.5, 0.05], METAL);
    draw([side * SCREEN_FOOT_M, 0.03, 0], [0.08, 0.06, 0.8], METAL);
  }
}

/** The projector on its small table. */
function drawProjector(draw: DrawPart): void {
  draw([0, 0.78, 0], [0.55, 0.04, 0.42], 0xd8d6cf);
  for (const along of [-0.22, 0.22])
    for (const across of [-0.16, 0.16]) draw([along, 0.39, across], [0.03, 0.78, 0.03], METAL);
  draw([0, 0.87, 0], [0.34, 0.12, 0.26], 0xe9e9e6);
  draw([-0.1, 0.87, -0.15], [0.09, 0.09, 0.03], 0x1b2226);
  draw([0.12, 0.89, 0.14], [0.03, 0.03, 0.02], 0xe03a2e);
}

/** Lectern, screen and projector at the places that the stage gives them. */
export function drawSeminarStage(batch: CityBatch, stage: CampusStage, picture: MeshBasicMaterial): void {
  const frame = stageFrame(stage);
  const facing = stageTurn(stage);
  const partsAt =
    (spot: Spot): DrawPart =>
    ([along, up, across], size, color, turn = 0) => {
      const at = frame.at(spot.along + along, spot.across + across, stage.floor + up);
      batch.part('part', at, size, facing + turn, color);
    };
  drawLectern(partsAt(stage.lectern));
  drawScreen(partsAt(stage.screen));
  const cornerAt = (along: number, up: number) =>
    frame.at(stage.screen.along + along, stage.screen.across + 0.04, stage.floor + up);
  batch.quad(picture, [cornerAt(-1.3, 1.56), cornerAt(1.3, 1.56), cornerAt(1.3, 3.14), cornerAt(-1.3, 3.14)]);
  drawProjector(partsAt(stage.projector));
}
