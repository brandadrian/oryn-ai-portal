import type { Plane } from './plane';

export interface WindowLook {
  stone?: number;
  shutter?: number | null;
  isClosed?: boolean;
  hasHood?: boolean;
  out?: number;
}

const hasColor = (color: number | null | undefined): color is number => color !== null && color !== undefined;
const SHUTTER_KINDS = ['shutter', 'shutterFar'] as const;

function drawShutters(
  plane: Plane,
  [along, up, out]: readonly [number, number, number],
  [width, height]: readonly [number, number],
  color: number,
  spread: number,
): void {
  for (const side of [-1, 1])
    for (const kind of SHUTTER_KINDS)
      plane.part([along + side * spread, up, out], [width, height, 1], color, kind);
}

const kindOfGlass = (along: number, up: number): string =>
  Math.round(along * 7 + up * 3) & 3 ? 'curtain' : 'pane';

/** Window with frame, shutters and hood */
export function drawWindow(
  plane: Plane,
  [along, up]: readonly [number, number],
  [width, height]: readonly [number, number],
  look: WindowLook,
): void {
  const { stone = 0xb9b5a8, shutter, isClosed = false, hasHood = false, out = 0.05 } = look;
  if (isClosed && hasColor(shutter))
    drawShutters(plane, [along, up, out + 0.02], [width / 2, height * 1.02], shutter, width / 4);
  else plane.part([along, up, out], [width, height, 1], 0xe3e7ea, kindOfGlass(along, up));
  plane.part([along, up, out - 0.025], [width, height, 1], stone, 'frame');
  plane.part([along, up, out], [width, height, 1], stone, 'frameFar');
  if (!isClosed) {
    plane.part([along, up, out - 0.025], [width, height, 1], 0xffffff, 'sash');
    if (hasColor(shutter))
      drawShutters(
        plane,
        [along, up, out - 0.02],
        [width * 0.5, height * 1.03],
        shutter,
        width * 0.56 + width * 0.27,
      );
  }
  if (hasHood) {
    plane.part([along, up + height / 2 + 0.17, 0.12], [width * 1.2, 0.16, 0.16], stone, 'trim');
    plane.part([along, up + height / 2 + 0.29, 0.24], [width * 1.5, 0.08, 0.28], stone);
  }
}
