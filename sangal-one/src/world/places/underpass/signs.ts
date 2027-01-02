import type { Material } from 'three';
import type { SignContent } from '../../../content/schemas/underpasses';
import type { LineFrame } from '../../../shared/geometry';
import { crossingFace, sideFace, type Range } from '../../building-kit/line-faces';
import type { Site } from './site';

const CASE_COLOR = 0x2a3034;
const HALF_DEPTH = 0.045;
/** Distance from the middle of a sign to the ceiling */
const TO_CEILING_M = 0.3;

interface HangingSign {
  front: SignContent;
  back: SignContent;
  /** Height of its middle */
  height: number;
  halfWidth: number;
}

export const signSize = (halfWidth: number): [halfWidth: number, halfHeight: number] => [
  halfWidth,
  halfWidth / 8,
];

/** Panel on one side of an object that faces along the frame. Side 1 is its front. */
export function drawPanel(
  { shapes }: Site,
  { frame, side, distance }: { frame: LineFrame; side: 1 | -1; distance: number },
  height: number,
  size: readonly [halfWidth: number, halfHeight: number],
  picture: Material,
): void {
  const moved = frame.shifted(side * distance);
  shapes.panel(side === 1 ? moved.reversed() : moved, height, size, picture);
}

/** Sign under the ceiling. The front is read by someone who looks along the frame. */
export function drawHangingSign(site: Site, frame: LineFrame, sign: HangingSign): void {
  const { shapes, materials } = site;
  const { height, halfWidth, front, back } = sign;
  const size = signSize(halfWidth);
  const halfHeight = size[1];
  const depth = { frame, distance: HALF_DEPTH };
  drawPanel(site, { ...depth, side: -1 }, height, size, materials.signs.sign(front));
  drawPanel(site, { ...depth, side: 1 }, height, size, materials.signs.sign(back));

  const along: Range = [-HALF_DEPTH, HALF_DEPTH];
  const [bottom, top] = [height - halfHeight, height + halfHeight];
  for (const y of [bottom, top])
    shapes.plain(CASE_COLOR, ...crossingFace(frame, along, [-halfWidth, halfWidth], [y, y]));
  for (const across of [-halfWidth, halfWidth])
    shapes.plain(CASE_COLOR, ...sideFace(frame, along, across, [bottom, bottom], [top, top]));
  for (const across of [-0.8 * halfWidth, 0.8 * halfWidth])
    shapes.post(frame.at(0, across, top), TO_CEILING_M - halfHeight + 0.02, 0.012, 0x6a7276);
}
