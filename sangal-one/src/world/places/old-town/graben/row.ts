import type { Material } from 'three';
import type { Plane } from './plane';
import { drawWindow } from './windows';

const GRANITE = 0xa39e93;
const IRON = 0x2b2f31;

/** A row of windows of 1840 between two places on a wall */
export interface RowLook {
  wall: Material;
  /** Number of axes */
  count: number;
  shutter: number | null;
  stone?: number;
  /** Without it the ground floor has no windows */
  hasGround?: boolean;
  hasGroundShutters?: boolean;
  dormers?: number;
  doors?: readonly number[];
  shut?: readonly number[];
  /** Place of the balcony as a share of the width */
  balcony?: number;
  /** Place of the down pipe */
  pipe?: number;
}

interface Span {
  from: number;
  to: number;
}

function drawDoor(plane: Plane, along: number, stone: number): void {
  const { base } = plane;
  plane.part([along, base + 1.35, 0.1], [1.5, 2.9, 0.16], stone);
  plane.part([along, base + 1.15, 0.14], [1.1, 2.3, 0.1], 0x4a4f4c);
  plane.part([along, base + 2.5, 0.2], [1.1, 0.34, 1], 0xe3e7ea, 'pane');
  for (const step of [0, 1])
    plane.part(
      [along, base - 0.02 + 0.14 * step, (1.1 - 0.35 * step) / 2],
      [2, 0.16, 1.1 - 0.35 * step],
      GRANITE,
    );
}

function drawAxes(plane: Plane, { from, to }: Span, look: RowLook): void {
  const { count, shutter, stone = 0xb9b5a8, hasGround = true, doors = [], shut = [] } = look;
  const spacing = (to - from) / count;
  const eave = plane.eave;
  for (let i = 0; i < count; i++) {
    const along = from + (i + 0.5) * spacing;
    const width = Math.min(1.05, spacing * 0.44);
    drawWindow(plane, [along, eave - 2.05], [width, 1.6], {
      stone,
      shutter,
      isClosed: shut.includes(i + count),
    });
    drawWindow(plane, [along, eave - 5.15], [width, 1.78], {
      stone,
      shutter,
      isClosed: shut.includes(i),
      hasHood: true,
    });
    if (!hasGround) continue;
    const up = plane.base + 1.55;
    if (doors.includes(i)) drawDoor(plane, along, stone);
    else
      drawWindow(plane, [along, up + 0.2], [width, 1.75], {
        stone,
        shutter: look.hasGroundShutters ? shutter : null,
      });
  }
}

/** Belt course, plinth, dentils and edge of the roof */
function drawLedges(plane: Plane, { from, to }: Span, { stone = 0xb9b5a8, hasGround = true }: RowLook): void {
  const { base, eave } = plane;
  const middle = (from + to) / 2;
  const width = to - from;
  plane.part([middle, eave - 7, 0.09], [width, 0.2, 0.14], stone);
  if (hasGround) plane.part([middle, base + 0.15, 0.07], [width, 0.9, 0.1], 0xb0aca2);
  plane.part([middle, eave - 0.55, 0.1], [width, 0.14, 0.14], stone);
  plane.part([middle, eave - 0.16, 0.3], [width + 0.05, 0.2, 0.34], 0xd9d6cb);
  plane.part([middle, eave + 0.02, 0.36], [width + 0.1, 0.13, 0.66], 0x5b5650);
  for (let along = from + 0.2; along < to - 0.1; along += 0.42)
    plane.part([along, eave - 0.36, 0.2], [0.2, 0.16, 0.2], 0xd2cec2, 'trim');
}

function drawDormers(plane: Plane, { from, to }: Span, dormers: number): void {
  const { eave } = plane;
  for (let i = 0; i < dormers; i++) {
    const along = from + ((i + 0.5) * (to - from)) / dormers;
    plane.part([along, eave + 0.9, -1.55], [1.05, 1.15, 1.6], 0x8a7f72);
    plane.part([along, eave + 0.92, -0.72], [0.68, 0.85, 1], 0xdfe6ea, 'pane');
    plane.part([along, eave + 0.92, -0.73], [0.68, 0.85, 1], 0xe6e2d6, 'frameFar');
    plane.part([along, eave + 0.92, -0.73], [0.68, 0.85, 1], 0xffffff, 'sash');
    plane.part([along, eave + 1.47, -0.58], [1.45, 0.48, 1.9], 0x6c5143, 'giebel');
  }
}

function drawPipe(plane: Plane, along: number): void {
  const { base, eave } = plane;
  plane.part([along, (eave - 0.3 + base) / 2, 0.16], [0.1, eave - 0.3 - base, 0.1], 0x6a5f55);
  plane.part([along, eave - 0.35, 0.34], [0.12, 0.3, 0.1], 0x6a5f55);
}

function drawBalcony(plane: Plane, { from, to }: Span, share: number, stone: number): void {
  const along = from + share * (to - from);
  const up = plane.eave - 6.25;
  const width = 3.2;
  plane.part([along, up, 0.55], [width, 0.14, 1.05], stone);
  for (const step of [-1.3, 0, 1.3]) {
    plane.part([along + step, up - 0.25, 0.45], [0.1, 0.36, 0.85], IRON);
    plane.part([along + step, up - 0.55, 0.22], [0.08, 0.3, 0.4], IRON);
  }
  plane.part([along, up + 1, 1.02], [width, 0.06, 0.06], IRON);
  plane.part([along, up + 0.2, 1.02], [width, 0.04, 0.04], IRON);
  for (let i = 0; i <= 16; i++)
    plane.part([along + (i / 16 - 0.5) * width, up + 0.55, 1.01], [0.035, 0.95, 0.035], IRON, 'trim');
  for (const side of [-1, 1]) {
    plane.part([along + (side * width) / 2, up + 1, 0.5], [0.06, 0.06, 1], IRON);
    for (let i = 1; i < 5; i++)
      plane.part([along + (side * width) / 2, up + 0.55, i * 0.2], [0.035, 0.95, 0.035], IRON, 'trim');
  }
}

/** Plaster, windows, doors, ledges, dormers, pipe and balcony between `from` and `to` */
export function drawRow(plane: Plane, [from, to]: readonly [number, number], look: RowLook): void {
  const span = { from, to };
  plane.quad(look.wall, [from, to], [plane.base - 0.3, plane.eave], 0.03);
  drawAxes(plane, span, look);
  drawLedges(plane, span, look);
  drawDormers(plane, span, look.dormers ?? 0);
  if (look.pipe !== undefined) drawPipe(plane, look.pipe);
  if (look.balcony !== undefined) drawBalcony(plane, span, look.balcony, look.stone ?? 0xb9b5a8);
}
