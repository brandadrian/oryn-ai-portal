// Low walls with railings or glass around the openings in the ground
import { stripHeightAt } from '../../../domain/levels/level-map';
import { groundBeside, type Way } from '../../../domain/underpass/layout';
import { pictureArea } from '../../building-kit/face-batch';
import { crossingFace, frontFace, piecesOf, sideFace, type Range } from '../../building-kit/line-faces';
import type { Site } from './site';

const WALL_COLOR = 0xdedad0;
const CAP_COLOR = 0xc4bfb3;
const RAIL_COLOR = 0xaab2b4;
const RAIL_SIDE_COLOR = 0x7d868a;
const BAR_COLOR = 0x59626a;
const POST_COLOR = 0x8c9598;
const POST_RADIUS = 0.022;

/** Space between two bars of a railing */
const BAR_DISTANCE_M = 0.2;
const BAR_M = 0.028;

/** Left or right of the way */
export type Side = -1 | 1;

const raise = ([start, end]: Range, by: number): Range => [start + by, end + by];

/** Stairs to the platforms have bars, the wide stairs to the square have glass */
const hasBars = ({ content }: Way): boolean => content.kind !== 'mainStairs';

/** Places of the bars in a piece between two posts */
const barsIn = ([start, end]: Range): Range[] => {
  const count = Math.max(1, Math.round((end - start) / BAR_DISTANCE_M));
  return Array.from({ length: count }, (_, bar): Range => {
    const middle = start + ((end - start) * (bar + 0.5)) / count;
    return [middle - BAR_M / 2, middle + BAR_M / 2];
  });
};

export function drawSideParapet({ faces, materials, shapes }: Site, way: Way, side: Side): void {
  const { frame, length, halfWidth } = way.strip;
  const across = side * (halfWidth + 0.08);
  const groundAt = (along: number) => Math.max(groundBeside(way, along), stripHeightAt(way.strip, along));
  for (const along of piecesOf(way.content.openFrom, length, 1.5, 0.05)) {
    const [start, end] = along;
    const ground: Range = [groundAt(start), groundAt(end)];
    const sides = (offset: number, bottom: number, top: number) =>
      sideFace(frame, along, across + offset, raise(ground, bottom), raise(ground, top));
    const caps = (halfThickness: number, height: number) =>
      crossingFace(frame, along, [across - halfThickness, across + halfThickness], raise(ground, height));

    for (const offset of [-0.08, 0.08])
      faces.add(materials.wall, sides(offset, -0.5, 0.14), WALL_COLOR, pictureArea(0, 0, 0.5, 0.2));
    shapes.plain(CAP_COLOR, ...caps(0.08, 0.14));
    const inner: Range = [start + 0.04, end - 0.04];
    if (hasBars(way))
      for (const bar of barsIn(inner))
        shapes.plain(BAR_COLOR, ...sideFace(frame, bar, across, raise(ground, 0.14), raise(ground, 1)));
    else faces.add(materials.glass, sideFace(frame, inner, across, raise(ground, 0.16), raise(ground, 1)));
    shapes.plain(RAIL_COLOR, ...caps(0.035, 1.02));
    for (const offset of [-0.03, 0.03]) shapes.plain(RAIL_SIDE_COLOR, ...sides(offset, 0.98, 1.02));
    shapes.post(frame.at(start + 0.02, across, ground[0]), 1, POST_RADIUS, POST_COLOR);
  }
}

/** Wall, glass and rail above the place where the ceiling ends. */
export function drawFrontParapet({ content, faces, materials, shapes }: Site, way: Way): void {
  const { frame, halfWidth } = way.strip;
  const { openFrom } = way.content;
  const wide: Range = [-halfWidth - 0.16, halfWidth + 0.16];
  const inner: Range = [-halfWidth, halfWidth];
  const roof = stripHeightAt(way.strip, openFrom) + content.height;
  const top = groundBeside(way, openFrom) + 0.14;
  const picture = pictureArea(0, 0, halfWidth, 0.4);
  for (const [along, bottom] of [
    [openFrom, roof],
    [openFrom - 0.16, top - 0.7],
  ] as const)
    faces.add(materials.wall, frontFace(frame, along, wide, [bottom, top]), WALL_COLOR, picture);
  shapes.plain(CAP_COLOR, ...crossingFace(frame, [openFrom, openFrom - 0.16], wide, [top, top]));

  const middle = openFrom - 0.08;
  const railHeight = top + 0.88;
  if (hasBars(way))
    for (const bar of barsIn(inner))
      shapes.plain(BAR_COLOR, ...frontFace(frame, middle, bar, [top, railHeight]));
  else faces.add(materials.glass, frontFace(frame, middle, inner, [top, railHeight]));
  const postDistance = halfWidth / Math.round(halfWidth / 1.2);
  for (let across = -halfWidth; across <= halfWidth + 0.01; across += postDistance)
    shapes.post(frame.at(middle, across, top), 0.88, POST_RADIUS, POST_COLOR);
  const rail: Range = [openFrom - 0.12, openFrom - 0.04];
  shapes.plain(RAIL_COLOR, ...crossingFace(frame, rail, inner, [railHeight, railHeight]));
}
