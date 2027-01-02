import type { Material } from 'three';
import type { LocalFrame, LocalPlace } from './local-frame';
import { DARK, GOLD, LIGHT, type Sculptor } from './sculptor';

/** Out from the outline and height, and the colour of the band below it if it differs */
export type ProfileStep = readonly [out: number, up: number, color?: number];
/** Along and out in a frame */
export type OutlinePoint = readonly [along: number, out: number];

interface SweepOptions {
  isClosed?: boolean;
  /** A point on the inner side of the outline */
  inside?: OutlinePoint;
  material?: Material;
}

type Direction = readonly [number, number];

/** Outward direction of every side of the outline */
function sideDirections(
  outline: readonly OutlinePoint[],
  isClosed: boolean,
  [insideX, insideZ]: OutlinePoint,
): Direction[] {
  const count = outline.length;
  const sides: Direction[] = [];
  for (let i = 0; i < (isClosed ? count : count - 1); i++) {
    const [a0, b0] = outline[i] ?? [0, 0];
    const [a1, b1] = outline[(i + 1) % count] ?? [0, 0];
    const length = Math.hypot(a1 - a0, b1 - b0);
    let side: Direction = [(b1 - b0) / length, (a0 - a1) / length];
    if (side[0] * ((a0 + a1) / 2 - insideX) + side[1] * ((b0 + b1) / 2 - insideZ) < 0)
      side = [-side[0], -side[1]];
    sides.push(side);
  }
  return sides;
}

/** Direction at every corner, long enough that the offset sides meet */
function cornerDirections(sides: readonly Direction[], count: number, isClosed: boolean): Direction[] {
  const corners: Direction[] = [];
  for (let i = 0; i < count; i++) {
    const before = sides[i - 1] ?? (isClosed ? sides[count - 1] : sides[0]) ?? [0, 0];
    const after = sides[i] ?? sides[i - 1] ?? [0, 0];
    const stretch = 1 + before[0] * after[0] + before[1] * after[1];
    corners.push([(before[0] + after[0]) / stretch, (before[1] + after[1]) / stretch]);
  }
  return corners;
}

/** Draws a profile of ledges around an outline. */
export function sweep(
  sculptor: Sculptor,
  frame: LocalFrame,
  [outline, profile]: readonly [readonly OutlinePoint[], readonly ProfileStep[]],
  color: number,
  options: SweepOptions = {},
): void {
  const { isClosed = true, inside = [0, 0], material = sculptor.materials.stone } = options;
  const count = outline.length;
  const sides = sideDirections(outline, isClosed, inside);
  const corners = cornerDirections(sides, count, isClosed);
  const at = (i: number, out: number, up: number): LocalPlace => [
    (outline[i]?.[0] ?? 0) + (corners[i]?.[0] ?? 0) * out,
    up,
    (outline[i]?.[1] ?? 0) + (corners[i]?.[1] ?? 0) * out,
  ];
  for (let j = 1; j < profile.length; j++) {
    const [fromOut, fromUp] = profile[j - 1] ?? [0, 0];
    const [toOut, toUp, bandColor] = profile[j] ?? [0, 0];
    for (let i = 0; i < sides.length; i++) {
      const next = (i + 1) % count;
      frame.polygon(material, bandColor ?? color, [
        at(i, fromOut, fromUp),
        at(next, fromOut, fromUp),
        at(next, toOut, toUp),
        at(i, toOut, toUp),
      ]);
    }
  }
}

export interface ShieldShape {
  halfWidth: number;
  bottom: number;
  /** Height of the upper edge along the width */
  top: (along: number) => number;
  /** How far out the plate stands along the width */
  front: (along: number) => number;
  thickness: number;
  color: number;
  pieces?: number;
}

/** Plate with a curved upper edge, covered with copper */
export function drawShield(sculptor: Sculptor, frame: LocalFrame, shape: ShieldShape): void {
  const { halfWidth: half, bottom: y, top, front, thickness: thick, color, pieces = 36 } = shape;
  const { stone, sheet } = sculptor.materials;
  const rim = 0.16;
  for (let i = 0; i < pieces; i++) {
    const left = -half + (i * 2 * half) / pieces;
    const right = left + (2 * half) / pieces;
    const [topLeft, topRight, outLeft, outRight] = [top(left), top(right), front(left), front(right)];
    frame.polygon(stone, color, [
      [left, y, outLeft],
      [right, y, outRight],
      [right, topRight, outRight],
      [left, topLeft, outLeft],
    ]);
    frame.polygon(stone, DARK, [
      [right, y, outRight - thick],
      [left, y, outLeft - thick],
      [left, topLeft, outLeft - thick],
      [right, topRight, outRight - thick],
    ]);
    frame.polygon(stone, LIGHT, [
      [left, topLeft - 0.05, outLeft + rim],
      [right, topRight - 0.05, outRight + rim],
      [right, topRight + 0.2, outRight + rim],
      [left, topLeft + 0.2, outLeft + rim],
    ]);
    frame.polygon(sheet, 0x6f8f80, [
      [left, topLeft + 0.2, outLeft + rim],
      [right, topRight + 0.2, outRight + rim],
      [right, topRight + 0.2, outRight - thick - rim],
      [left, topLeft + 0.2, outLeft - thick - rim],
    ]);
    frame.polygon(stone, DARK, [
      [left, topLeft - 0.05, outLeft + rim],
      [right, topRight - 0.05, outRight + rim],
      [right, topRight - 0.05, outRight],
      [left, topLeft - 0.05, outLeft],
    ]);
  }
  for (const side of [-1, 1])
    frame.polygon(stone, color, [
      [side * half, y, front(half)],
      [side * half, y, front(half) - thick],
      [side * half, top(half) + 0.2, front(half) - thick],
      [side * half, top(half) + 0.2, front(half)],
    ]);
}

/** Balustrade with a rail at the top and the bottom */
export function drawRailing(
  frame: LocalFrame,
  halfWidth: number,
  [up, out]: readonly [number, number],
  color = 0xe6e1d4,
): void {
  frame.part('part', [0, up + 0.94, out], [halfWidth * 2, 0.16, 0.34], color);
  frame.part('part', [0, up + 0.06, out], [halfWidth * 2, 0.12, 0.34], color);
  const count = Math.round(halfWidth * 5);
  for (let i = 0; i < count; i++)
    frame.part(
      'trim',
      [((i + 0.5) / count) * halfWidth * 2 - halfWidth, up + 0.5, out],
      [0.15, 0.78, 0.15],
      color,
    );
}

/** Golden rays of a star, four bars turned against each other */
export function drawRays(frame: LocalFrame, place: LocalPlace, radius: number, color = GOLD): void {
  for (let i = 0; i < 4; i++) frame.part('part', place, [radius * 2, 0.07, 0.05], color, (i * Math.PI) / 4);
}

/** Round-arched opening of the kind `kind` with its frame */
export function drawArch(
  frame: LocalFrame,
  kind: string,
  [along, up, out]: LocalPlace,
  [width, height]: readonly [number, number],
  colors: readonly [frame?: number, tint?: number] = [],
): void {
  const [frameColor = LIGHT, tint = 0xffffff] = colors;
  frame.part(kind, [along, up, out + 0.03], [width, height / 1.9, 1], tint);
  frame.part('rund', [along, up, out], [width, height / 1.9, 1.2], frameColor);
}

/** Pointed window with frame and sill */
export function drawPointedWindow(
  frame: LocalFrame,
  [along, up, out]: LocalPlace,
  [width, height]: readonly [number, number],
  color = DARK,
  kind = 'spitzfenster',
): void {
  frame.part(kind, [along, up, out + 0.04], [width, height / 2.7, 1]);
  frame.part('spitzrahmen', [along, up, out], [width, height / 2.7, 1], color);
  frame.part('part', [along, up - height / 2 - 0.12, out + 0.1], [width * 1.35, 0.2, 0.5], color);
}

/** Round window or round shutter with a ring */
export function drawRoundWindow(
  frame: LocalFrame,
  [along, up, out]: LocalPlace,
  [width, height]: readonly [number, number],
  look: readonly [ring?: number, kind?: string, tint?: number] = [],
): void {
  const [ring = LIGHT, kind = 'auge', tint = 0xffffff] = look;
  frame.part(kind, [along, up, out + 0.04], [width, height, 1], tint);
  frame.part('augenring', [along, up, out + 0.03], [width, height, 1.6], ring);
}
