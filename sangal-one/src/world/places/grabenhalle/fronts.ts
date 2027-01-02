import type { Material } from 'three';
import { WallFrame } from '../../building-kit/wall-frame';
import type { MeasuredCityWall } from '../measured-walls';

export const STONE = 0xcfc9ba;
export const EAVE_COLOR = 0x5a4438;
const WHITE = 0xf6f4ec;
export const STREET_FOOT_M = 5;

/** Materials of the fronts, painted once */
export interface HallPictures {
  mural: Material;
  posters: Material;
  logo: Material;
  /** The sign of the hall, taken from the shared signs when it is drawn */
  sign: () => Material;
  darkTiles: Material;
  /** Creates the plaster of a small gable, a new one for every gable */
  plaster: () => Material;
}

export interface HallFront {
  frame: WallFrame;
  wall: MeasuredCityWall;
  pictures: HallPictures;
}

/** Upright window with frame, sash and two bars */
export function drawTallWindow(
  frame: WallFrame,
  [along, up]: [number, number],
  [width, height]: [number, number],
): void {
  frame.part('pane', [along, up, 0.06], [width, height, 1], 0xe2e8ea);
  frame.part('frame', [along, up, 0.03], [width, height, 1], STONE);
  frame.part('frameFar', [along, up, 0.05], [width, height, 1], STONE);
  frame.part('sash', [along, up, 0.04], [width, height, 1], WHITE);
  for (const share of [-0.25, 0.25])
    frame.part('trim', [along, up + share * height, 0.07], [width, 0.05, 0.04], WHITE);
}

/** One of six posters, as two triangles of the poster picture */
function drawPoster(frame: WallFrame, posters: Material, [along, up]: [number, number], index: number): void {
  const width = 0.9;
  const [left, right] = [index / 6 + 0.002, (index + 1) / 6 - 0.002];
  const corner = (across: number, upwards: number) =>
    frame.at(along + (across * width) / 2, up + upwards * width * 0.72, 0.2);
  frame.batch.triangle(posters, [corner(-1, -1), corner(1, -1), corner(1, 1)], [left, 0, right, 0, right, 1]);
  frame.batch.triangle(posters, [corner(-1, -1), corner(1, 1), corner(-1, 1)], [left, 0, right, 1, left, 1]);
}

/** Flat annexes: raw concrete, in the south with mural, logo and entrance */
export function drawAnnex({ frame, pictures }: HallFront, middleZ: number): void {
  const { length, height } = frame;
  frame.part('part', [0, height - 0.12, 0.06], [length + 0.1, 0.3, 0.24], 0x9b9c98);
  frame.part('part', [0, 0.12, 0.04], [length, 0.24, 0.1], 0x8d8c86);
  if (length > 8.5 && middleZ > -304) {
    const edge = length / 2 - 0.2;
    frame.face(pictures.mural, [-edge, edge - 1.6], [0.3, height - 0.35], 0.05);
    frame.face(pictures.sign(), [-edge, -edge + 3.6], [height - 0.78, height - 0.36], 0.12);
  } else if (length > 6.4 && length < 7) drawEntrance(frame, pictures.logo);
  else if (length > 7 && length < 8.5)
    frame.face(pictures.mural, [-length / 2 + 0.2, length / 2 - 0.2], [0.3, height - 0.3], 0.05, [0.55, 1]);
  else if (length > 3) frame.part('part', [0, 1.1, 0.06], [1.1, 2.1, 0.1], 0x3b4446);
}

function drawEntrance(frame: WallFrame, logo: Material): void {
  frame.face(logo, [-2.75, -0.35], [0.75, 3.15], 0.08);
  frame.part('part', [1.7, 1.25, 0.06], [2.1, 2.5, 0.12], 0x2b2f31);
  for (const side of [-0.5, 0.5]) frame.part('part', [1.7 + side, 1.2, 0.12], [0.94, 2.3, 0.06], 0x7c2e28);
  frame.part('part', [1.7, 2.75, 0.6], [2.8, 0.12, 1.2], 0x6f7477);
  for (let i = 0; i < 3; i++)
    frame.part('part', [1.7, 0.08 - i * 0.13, 0.5 + i * 0.3], [2.5, 0.14, 0.7 + i * 0.3], 0xa3a29b);
  frame.part('part', [1.7, 2.3, 0.14], [0.4, 0.12, 0.06], 0xf3e9b8);
}

/** Gable: large round arched window with a light surround */
export function drawGable({ frame }: HallFront): void {
  const { length } = frame;
  frame.part('part', [0, 0.55, 0.05], [length, 0.18, 0.14], STONE);
  const up = 2.35;
  if (length <= 9) return;
  const scale = length > 11 ? 1 : 0.8;
  frame.batch.part('arch', frame.at(0, up, 0.09), [3 * scale, 2 * scale, 1], frame.turn, 0xdfe6e8);
  frame.batch.part('ring', frame.at(0, up, 0.02), [3 * scale, 2 * scale, 1], frame.turn, STONE);
  for (const along of [-0.75, 0, 0.75])
    frame.part('part', [along * scale, up - 0.35, 0.1], [0.07, 3 * scale, 0.05], 0xf4f2ea);
  for (const share of [-1, 0, 0.7])
    frame.part('part', [0, up + share * scale, 0.1], [2.9 * scale, 0.07, 0.05], 0xf4f2ea);
  for (const along of [-4.2, 4.2]) drawTallWindow(frame, [along * scale, 1.55], [0.95, 1.5]);
}

/** Front of the hall with pilasters, tall windows and posters along the street */
export function drawHallSide({ frame, wall, pictures }: HallFront): void {
  const { length, height } = frame;
  const isStreet = (wall[4] ?? 0) < STREET_FOOT_M;
  const bays = Math.max(1, Math.round(length / 2.9));
  const bay = length / bays;
  frame.part('part', [0, isStreet ? 0.6 : 0.3, 0.06], [length, isStreet ? 1.2 : 0.6, 0.14], 0xaaa598);
  frame.part('part', [0, isStreet ? 1.25 : 0.65, 0.08], [length, 0.14, 0.18], STONE);
  for (let j = 0; j <= bays; j++)
    frame.part(
      'part',
      [Math.max(-length / 2 + 0.22, Math.min(length / 2 - 0.22, j * bay - length / 2)), height / 2, 0.06],
      [0.42, height, 0.13],
      0x9a9386,
    );
  if (length > 2.5)
    for (let j = 0; j < bays; j++)
      drawTallWindow(frame, [(j + 0.5) * bay - length / 2, isStreet ? 3.5 : 2], [1.25, isStreet ? 2.9 : 2.1]);
  frame.part('part', [0, height - 0.75, 0.06], [length, 0.12, 0.12], STONE);
  if (isStreet) drawPosters(frame, pictures.posters);
}

function drawPosters(frame: WallFrame, posters: Material): void {
  const { length } = frame;
  if (length > 4)
    for (let i = 0; i < Math.floor(length / 1.25); i++)
      drawPoster(
        frame,
        posters,
        [(i + 0.5) * 1.25 - length / 2 + 0.1, 1.05 + (i % 2) * 0.06],
        (i * 5 + Math.round(length)) % 6,
      );
}
