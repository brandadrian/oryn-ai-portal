import type { Mason } from '../../building-kit/masonry/mason';
import type { Span } from '../../building-kit/masonry/wall-surface';
import type { BankDrawing, BankSide } from './bank-drawing';
import { BAND, OUT } from './storeys';
import { level } from './upper-floors';

const CEILING = BAND[0];
const PANEL_M = 2.6;
const FRAME_M = 0.07;
const COLUMN = { size: 0.5, every: 3, out: -0.3, below: 0.6 };
const LAMPS = { every: 2.6, out: -0.6, size: 0.16 };
const LAMP = 0xfff0cf;
const PORTAL = { height: 2.75, frame: 0.24, front: -0.25, leaf: 1.15 };
const BOARD = { width: 1.1, height: 1.9, gap: 0.35 };
const BOARD_COLOR = 0x222527;
const LETTERS = { ratio: 7.4, height: 0.98 };
const SINK_M = 0.3;

/** Lowest ground before a part of the side. The glass stands in it, the street is not level. */
function footAt(
  { groundAt }: BankDrawing,
  { mason }: BankSide,
  along: readonly number[],
  out: number,
): number {
  return Math.min(
    ...along.map((place) => {
      const [x, , z] = mason.surface.at(place, 0, out);
      return groundAt(x, z);
    }),
  );
}

/** Glass from the ground to the ceiling with thin light frames */
function drawGlass(bank: BankDrawing, side: BankSide): void {
  const { mason, reach } = side;
  const { materials, colors } = bank;
  const [left, right] = reach(OUT.hall);
  const count = Math.max(1, Math.round((right - left) / PANEL_M));
  const width = (right - left) / count;
  const glass = mason.with(materials.hallGlass);
  for (let i = 0; i <= count; i++) {
    const [from, to] = [left + i * width, left + (i + 1) * width];
    const foot = footAt(bank, side, i < count ? [from, to] : [from], OUT.hall);
    if (i < count) glass.picture([from, to], [foot, CEILING], OUT.hall);
    if (i < count) mason.face([from, to], [foot - SINK_M * 2, foot + 0.08], OUT.hall + 0.02);
    const height = CEILING - foot;
    mason.part(
      'trim',
      [from, foot + height / 2, OUT.hall + FRAME_M],
      [FRAME_M, height, FRAME_M],
      colors.hallFrames,
    );
  }
}

/** Ceiling of the space before the glass with its lamps, and the columns that carry the building */
function drawArcade(bank: BankDrawing, side: BankSide): void {
  const { materials, near, colors } = bank;
  const { mason, length, bays, bay, entrance } = side;
  level(mason.with(materials.soffit), side, CEILING, [OUT.hall, OUT.band]);
  const details = mason.with(materials.soffit, near);
  for (let along = LAMPS.every / 2; along < length; along += LAMPS.every)
    details.part('trim', [along, CEILING - 0.01, LAMPS.out], [LAMPS.size, 0.03, LAMPS.size], LAMP);
  for (let i = 0; i <= bays; i += COLUMN.every) {
    const along = Math.min(Math.max(i * bay, COLUMN.size), length - COLUMN.size);
    if (entrance && Math.abs(along - entrance.along) < entrance.width / 2 + COLUMN.size) continue;
    const foot = footAt(bank, side, [along], COLUMN.out) - COLUMN.below;
    mason.part(
      'part',
      [along, (foot + CEILING) / 2, COLUMN.out],
      [COLUMN.size, CEILING - foot, COLUMN.size],
      colors.concrete,
    );
  }
}

/** Light frame that stands out of the glass, with sliding doors in it */
function drawPortal(bank: BankDrawing, side: BankSide): void {
  const { mason, entrance } = side;
  if (!entrance) return;
  const { hallFrames, frames } = bank.colors;
  const { along, width } = entrance;
  const foot = footAt(bank, side, [along], PORTAL.front);
  const top = foot + PORTAL.height;
  const depth = PORTAL.front - OUT.hall;
  for (const end of [-1, 1]) {
    const post = along + (end * (width - PORTAL.frame)) / 2;
    const height = PORTAL.height + SINK_M;
    mason.part('part', [post, top - height / 2, PORTAL.front], [PORTAL.frame, height, depth], hallFrames);
    const board = along + end * (width / 2 + BOARD.gap + BOARD.width / 2);
    mason.part(
      'trim',
      [board, foot + 0.1 + BOARD.height / 2, OUT.hall + 0.1],
      [BOARD.width, BOARD.height, 0.1],
      BOARD_COLOR,
    );
  }
  mason.part('part', [along, top, PORTAL.front], [width, PORTAL.frame, depth], hallFrames);
  for (const place of [-2, -1, 0, 1, 2])
    mason.part(
      'trim',
      [
        along + place * PORTAL.leaf * ((width - 2 * PORTAL.frame) / (4 * PORTAL.leaf)),
        foot + PORTAL.height / 2,
        OUT.hall + 0.16,
      ],
      [0.07, PORTAL.height, 0.1],
      frames,
    );
}

/** The name on the band above the entrance, as plain text without the sign of the bank */
function drawName({ materials }: BankDrawing, { mason, entrance }: BankSide): void {
  if (!entrance) return;
  const half = (LETTERS.height * LETTERS.ratio) / 2;
  const middle = (BAND[0] + BAND[1]) / 2;
  const along: Span = [entrance.along - half, entrance.along + half];
  const up: Span = [middle - LETTERS.height / 2, middle + LETTERS.height / 2];
  const layers: readonly (readonly [Mason, number])[] = [
    [mason.with(materials.letterEdges), 0.03],
    [mason.with(materials.letterEdges), 0.07],
    [mason.with(materials.letters), 0.11],
  ];
  for (const [letters, out] of layers) letters.picture(along, up, OUT.band + out);
}

export function drawGroundFloor(bank: BankDrawing, side: BankSide): void {
  drawGlass(bank, side);
  drawArcade(bank, side);
  drawPortal(bank, side);
  drawName(bank, side);
}
