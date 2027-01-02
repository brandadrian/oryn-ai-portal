// Corners of faces beside a line, in the order that puts a picture upright on them
import type { LineFrame } from '../../shared/geometry';
import type { Corners } from './face-batch';

/** Start and end */
export type Range = readonly [number, number];

/** Lies flat or slopes along the line, the picture runs across the line. */
export const crossingFace = (
  frame: LineFrame,
  [start, end]: Range,
  [left, right]: Range,
  [startHeight, endHeight]: Range,
): Corners => [
  frame.at(start, left, startHeight),
  frame.at(start, right, startHeight),
  frame.at(end, right, endHeight),
  frame.at(end, left, endHeight),
];

/** Lies flat or slopes along the line, the picture runs along the line. */
export const followingFace = (
  frame: LineFrame,
  [start, end]: Range,
  [near, far]: Range,
  [startHeight, endHeight]: Range,
): Corners => [
  frame.at(start, near, startHeight),
  frame.at(end, near, endHeight),
  frame.at(end, far, endHeight),
  frame.at(start, far, startHeight),
];

/** Stands along the line. */
export const sideFace = (
  frame: LineFrame,
  [start, end]: Range,
  across: number,
  [startBottom, endBottom]: Range,
  [startTop, endTop]: Range,
): Corners => [
  frame.at(start, across, startBottom),
  frame.at(end, across, endBottom),
  frame.at(end, across, endTop),
  frame.at(start, across, startTop),
];

/** Stands across the line. */
export const frontFace = (
  frame: LineFrame,
  along: number,
  [left, right]: Range,
  [bottom, top]: Range,
): Corners => [
  frame.at(along, left, bottom),
  frame.at(along, right, bottom),
  frame.at(along, right, top),
  frame.at(along, left, top),
];

/** Cuts a length into pieces. The last one is shorter, pieces below `smallest` are left out. */
export function* piecesOf(start: number, end: number, length: number, smallest = 0): Generator<Range> {
  for (let from = start; from < end - smallest; from += length) yield [from, Math.min(end, from + length)];
}
