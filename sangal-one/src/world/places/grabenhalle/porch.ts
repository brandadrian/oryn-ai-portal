import { EAVE_COLOR, STONE, drawTallWindow, type HallFront } from './fronts';

const RISE_M = 1.65;
const OVERHANG_M = 0.5;
const ROOF_OUT_M = 0.95;
const ROOF_BACK_M = -2.6;

/** Small gable of the porch: dark tiles, plaster, edge boards and the sign */
function drawPorchGable({ frame, pictures }: HallFront): void {
  const { length, height } = frame;
  const [eave, ridge] = [height + 0.15, height + 1.55];
  for (const side of [-1, 1])
    frame.batch.quad(
      pictures.darkTiles,
      [
        frame.at(side * (length / 2 + OVERHANG_M), eave - 0.25, ROOF_OUT_M),
        frame.at(side * (length / 2 + OVERHANG_M), eave - 0.25, ROOF_BACK_M),
        frame.at(0, ridge, ROOF_BACK_M),
        frame.at(0, ridge, ROOF_OUT_M),
      ],
      1.4,
      1.2,
    );
  frame.batch.triangle(pictures.plaster(), [
    frame.at(-length / 2, eave - 0.2, 0.02),
    frame.at(length / 2, eave - 0.2, 0.02),
    frame.at(0, ridge - 0.15, 0.02),
  ]);
  for (const side of [-1, 1]) {
    const board = Math.hypot(length / 2 + OVERHANG_M, RISE_M);
    frame.part(
      'part',
      [side * (length / 4 + 0.25), (eave - 0.25 + ridge) / 2 - 0.07, ROOF_OUT_M],
      [board, 0.16, 0.1],
      EAVE_COLOR,
      -side * Math.atan2(RISE_M, length / 2 + OVERHANG_M),
    );
  }
  frame.face(pictures.sign(), [-1.9, 1.9], [3.42, 3.8], 0.16);
}

/** Porch on the street with a small gable */
export function drawPorch(front: HallFront): void {
  const { frame } = front;
  const { length, height } = frame;
  frame.part('part', [0, 0.5, 0.06], [length, 1, 0.14], 0xaaa598);
  for (const along of [-length / 2 + 0.3, length / 2 - 0.3])
    frame.part('part', [along, height / 2, 0.08], [0.5, height, 0.16], 0x9a9386);
  frame.part('part', [0, 1.75, 0.05], [2.3, 3.1, 0.12], STONE);
  for (const side of [-0.52, 0.52]) {
    frame.part('part', [side, 1.55, 0.12], [1, 2.7, 0.08], 0x5a3327);
    frame.part('pane', [side, 2.25, 0.17], [0.7, 1, 1], 0xd8dfe0);
  }
  drawTallWindow(frame, [0, 4.55], [1.5, 1.4]);
  for (let i = 0; i < 3; i++)
    frame.part('part', [0, 0.3 - i * 0.15, 0.45 + i * 0.32], [2.9, 0.15, 0.9], 0xb1aea4);
  drawPorchGable(front);
}
