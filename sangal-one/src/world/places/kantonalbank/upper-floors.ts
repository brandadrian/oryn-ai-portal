import type { Mason } from '../../building-kit/masonry/mason';
import type { Span } from '../../building-kit/masonry/wall-surface';
import type { BankDrawing, BankSide } from './bank-drawing';
import { BAND, OUT, PARAPET, WINDOW_ROWS } from './storeys';

const RIB_M = 0.42;
/** At a corner the ribs of both sides meet */
const CORNER_RIB_M = 0.3;
const FRAME_M = 0.08;
const GLASS_TINT = 0xd3dde4;
const BLIND = 0xb9b4a9;
const BLIND_SHARE = 0.22;
const RAILING_M = 0.95;
const BAYS_PER_JOINT = 2;

/** Level face that meets its neighbours at the corners */
export function level(mason: Mason, { reach }: BankSide, up: number, [back, front]: Span): void {
  const [[backLeft, backRight], [left, right]] = [reach(back), reach(front)];
  mason.quad([
    [left, up, front],
    [right, up, front],
    [backRight, up, back],
    [backLeft, up, back],
  ]);
}

/** Bronze panels below, between and above the windows */
function drawSpandrels({ materials }: BankDrawing, { mason, reach }: BankSide): void {
  const panels = mason.with(materials.spandrel);
  const edges = [BAND[1], ...WINDOW_ROWS.flat(), PARAPET[0]];
  for (let i = 0; i < edges.length; i += 2) {
    const up: Span = [edges[i] ?? 0, edges[i + 1] ?? 0];
    panels.face(reach(OUT.spandrel), up, OUT.spandrel);
    for (const height of up) panels.ledge(reach(OUT.spandrel), height, [OUT.glass, OUT.spandrel]);
  }
}

function drawWindows({ colors, random }: BankDrawing, { mason, bays, bay }: BankSide): void {
  for (const [bottom, top] of WINDOW_ROWS)
    for (let i = 0; i < bays; i++) {
      const along = (i + 0.5) * bay;
      const height = top - bottom;
      mason.part('pane', [along, (bottom + top) / 2, OUT.glass], [bay, height, 1], GLASS_TINT);
      if (random() > BLIND_SHARE) continue;
      const closed = height * (0.25 + random() * 0.75);
      mason.part('trim', [along, top - closed / 2, OUT.glass + 0.03], [bay, closed, 0.02], BLIND);
    }
  const width = bays * bay;
  for (const edge of WINDOW_ROWS.flat())
    mason.part('trim', [width / 2, edge, OUT.glass + 0.06], [width, FRAME_M * 1.4, 0.06], colors.frames);
}

/** Concrete ribs over all floors, with the dark frames of the windows beside them */
function drawRibs({ colors }: BankDrawing, { mason, reach, length, bays, bay }: BankSide): void {
  const up: Span = [BAND[1], PARAPET[0]];
  const [left, right] = reach(OUT.rib);
  const out: Span = [OUT.glass, OUT.rib];
  mason.block({ along: [Math.min(left, 0), CORNER_RIB_M], up, out });
  mason.block({ along: [length - CORNER_RIB_M, Math.max(right, length)], up, out });
  for (let i = 0; i <= bays; i++) {
    const along = i * bay;
    if (i && i < bays) mason.block({ along: [along - RIB_M / 2, along + RIB_M / 2], up, out });
    mason.part(
      'trim',
      [along, (up[0] + up[1]) / 2, OUT.glass + 0.09],
      [(i && i < bays ? RIB_M : 2 * CORNER_RIB_M) + 2 * FRAME_M, up[1] - up[0], 0.08],
      colors.frames,
    );
  }
}

/** Band under the storeys and edge of the roof */
function drawBands({ near, colors, materials }: BankDrawing, side: BankSide): void {
  const { mason, reach, length, bays, bay } = side;
  mason.face(reach(OUT.band), BAND, OUT.band);
  level(mason, side, BAND[1], [OUT.glass, OUT.band]);
  mason.face(reach(OUT.parapet), PARAPET, OUT.parapet);
  for (const up of PARAPET) level(mason, side, up, [OUT.glass, OUT.parapet]);
  mason.face(reach(OUT.glass), [PARAPET[1] - 0.3, PARAPET[1]], OUT.glass);
  const details = mason.with(materials.concrete, near);
  for (let i = BAYS_PER_JOINT; i < bays; i += BAYS_PER_JOINT) {
    const middle = (BAND[0] + BAND[1]) / 2;
    details.part('trim', [i * bay, middle, OUT.band + 0.008], [0.025, BAND[1] - BAND[0], 0.02], 0x7f7b73);
  }
  const top = PARAPET[1] + RAILING_M;
  for (const up of [top, top - RAILING_M / 2])
    details.part('trim', [length / 2, up, OUT.glass + 0.1], [length, 0.04, 0.04], colors.railing);
  for (let i = 0; i <= bays; i += BAYS_PER_JOINT)
    details.part(
      'trim',
      [i * bay, PARAPET[1] + RAILING_M / 2, OUT.glass + 0.1],
      [0.04, RAILING_M, 0.04],
      colors.railing,
    );
}

export function drawUpperFloors(bank: BankDrawing, side: BankSide): void {
  drawSpandrels(bank, side);
  drawWindows(bank, side);
  drawRibs(bank, side);
  drawBands(bank, side);
}
