import type { Span } from '../../../building-kit/wall-frame';
import type { ArchSize, Outline } from './arch-shapes';
import type { FacePlace, MarketFace } from './market-face';

const PANE = 0xdfe6ea;
const SASH = 0xffffff;
const BAR = 0xf2f0ea;
const MULLION = 0xf4f2ec;
const IRON = 0x565b5c;
const DOOR_FRAME = 0x8f8a80;
const DOOR_BAR = 0xb9b4a8;

/** Pair of wooden shutters beside a window whose middle is at `along`, `up` */
export function drawShutters(
  face: MarketFace,
  [along, up]: Span,
  [width, height]: Span,
  color: number,
): void {
  for (const side of [-1, 1])
    for (const kind of ['shutter', 'shutterFar'])
      face.part(
        [along + side * (width * 0.77 + 0.12), up, 0.05],
        [width * 0.5, height * 1.04, 1],
        color,
        0,
        kind,
      );
}

/** Window of the facade kit with `bars` panes across */
export function drawPane(
  face: MarketFace,
  [along, up, out = 0.03]: FacePlace,
  [width, height]: Span,
  color: number,
  bars = 2,
): void {
  face.part([along, up, out], [width, height, 1], PANE, 0, 'pane');
  for (const [kind, tint] of [
    ['frame', color],
    ['sash', SASH],
  ] as const)
    face.part([along, up, out - 0.01], [width, height, 1], tint, 0, kind);
  face.part([along, up, out], [width, height, 1], color, 0, 'frameFar');
  for (let i = 1; i < bars; i++)
    face.part([along + (i / bars - 0.5) * width, up, out + 0.03], [0.09, height, 0.08], BAR);
}

function drawArchShutters(
  face: MarketFace,
  [along, up]: Span,
  [half, springing, crown]: ArchSize,
  wood: number,
): void {
  for (const side of [-1, 1]) {
    const left = side * (half + 0.2);
    const right = side * (half * 1.95 + 0.2);
    const outline: Outline = [
      [left, 0],
      [left, crown * 0.98],
      [(left + right) / 2, crown * 0.93],
      [right, springing * 0.95],
      [right, 0],
    ];
    const body = face.site.arches.extruded(`s${[side, half, springing, crown].join(',')}`, outline, 0.07);
    face.lump(body, [along, up, 0.32], [1, 1, 1], wood);
    for (const share of [0.2, 0.75])
      face.part([along + (left + right) / 2, up + crown * share, 0.42], [half * 0.9, 0.1, 0.05], IRON);
  }
}

/** Arched window with a stone frame and, if `wood` is given, with shutters */
export function drawArchWindow(
  face: MarketFace,
  [along, up]: Span,
  size: ArchSize,
  color: number,
  wood?: number,
): void {
  const [half, , crown] = size;
  face.sheet(face.site.arches.pane(size), face.site.glass.arch, [along, up, 0.34]);
  face.lump(face.site.arches.ring(size, 0.16, 0.12), [along, up, 0.32], [1, 1, 1], color);
  face.part([along, up - 0.07, 0.4], [half * 2 + 0.5, 0.14, 0.3], color);
  for (let i = -1; i < 2; i++)
    face.part([along + i * half * 0.5, up + crown * 0.46, 0.37], [0.05, crown * 0.88, 0.05], MULLION);
  for (let i = 1; i < 5; i++)
    face.part([along, up + i * crown * 0.19, 0.37], [half * 1.95, 0.045, 0.05], MULLION);
  if (wood) drawArchShutters(face, [along, up], size, wood);
}

/** Arched door with glass, `out` before the wall, with a frame `frame` wide */
export function drawRoundDoor(
  face: MarketFace,
  [along, up, out = 0]: FacePlace,
  size: ArchSize,
  color: number,
  frame: number,
): void {
  const [half, springing, crown] = size;
  face.sheet(face.site.arches.pane(size), face.site.glass.arch, [along, up, out]);
  face.lump(
    face.site.arches.ring(size, frame, out ? 0.22 : 0.14),
    [along, up, out ? out + 0.05 : 0.02],
    [1, 1, 1],
    color,
  );
  for (const share of [-0.34, 0.34])
    face.part(
      [along + share * half * 2, up + crown * 0.45, out + 0.05],
      [0.1, crown * 0.9, 0.08],
      DOOR_FRAME,
    );
  face.part([along, up + springing, out + 0.05], [half * 2, 0.14, 0.1], DOOR_FRAME);
  face.part([along, up + springing * 0.5, out + 0.05], [0.08, springing, 0.08], DOOR_BAR);
}
