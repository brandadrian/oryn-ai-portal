import { stripHeightAt, type Strip } from '../../../domain/levels/level-map';
import type { Way } from '../../../domain/underpass/layout';
import { pictureArea } from '../../building-kit/face-batch';
import { crossingFace, frontFace, piecesOf, sideFace, type Range } from '../../building-kit/line-faces';
import { PICTURE_M, type Site } from './site';

const STEP_HEIGHT_M = 0.165;
/** Length of the level floor in front of the lowest step */
const LANDING_M = 0.9;
const EDGE_MARK = 0xe9e6dd;
const ROUGH_STRIP = 0x6c675e;
const YELLOW_MARK = 0xf0ce3c;
const DARK_RUBBER = 0x1f2224;

/** Inside the covered part it is a little darker */
const isUnderRoof = (way: Way, along: number): boolean => along <= way.content.openFrom;

export function drawSurface(site: Site, way: Way): void {
  const { halfWidth } = way.strip;
  if (way.content.kind === 'ramp') drawRamp(site, way);
  else if (way.content.kind === 'stairs') drawSteps(site, way, [-halfWidth, halfWidth], false);
  else drawMainStairs(site, way);
}

/** Wide stairs with two escalators in the middle. */
function drawMainStairs(site: Site, way: Way): void {
  const { halfWidth } = way.strip;
  drawSteps(site, way, [-halfWidth, -0.9], false);
  drawSteps(site, way, [0.9, halfWidth], false);
  drawSteps(site, way, [-0.75, -0.06], true);
  drawSteps(site, way, [0.06, 0.75], true);
  drawEscalatorRails(site, way.strip);
}

function drawRamp({ faces, materials }: Site, way: Way): void {
  const { strip } = way;
  const across: Range = [-strip.halfWidth, strip.halfWidth];
  for (const along of piecesOf(-LANDING_M, strip.length, 3)) {
    const heights: Range = [stripHeightAt(strip, along[0]) + 0.005, stripHeightAt(strip, along[1]) + 0.005];
    faces.add(
      materials.floor,
      crossingFace(strip.frame, along, across, heights),
      isUnderRoof(way, along[0]) ? 0xe6e6e2 : 0xffffff,
      pictureArea(across[0] / PICTURE_M, along[0] / PICTURE_M, across[1] / PICTURE_M, along[1] / PICTURE_M),
    );
  }
}

function drawSteps(site: Site, way: Way, across: Range, isEscalator: boolean): void {
  const { faces, materials, shapes } = site;
  const { frame, length, startHeight, endHeight } = way.strip;
  const count = Math.max(3, Math.round((endHeight - startHeight) / STEP_HEIGHT_M));
  const depth = length / count;
  const rise = (endHeight - startHeight) / count;
  const addFlat = (start: number, end: number, height: number, color: number) => {
    shapes.plain(color, ...crossingFace(frame, [start, end], across, [height, height]));
  };
  for (let step = 0; step < count; step++) {
    const start = step * depth;
    const bottom = startHeight + step * rise;
    const top = bottom + rise;
    shapes.plain(isEscalator ? 0x3c4043 : 0x8f8b83, ...frontFace(frame, start, across, [bottom, top]));
    const stone = isUnderRoof(way, start) ? 0xaeaaa1 : 0xc2bdb2;
    addFlat(start, (step + 1) * depth, top, isEscalator ? 0x565b5e : stone);
    if (isEscalator) continue;
    // Light strip on every edge, with a rough dark one behind it
    addFlat(start, start + 0.035, top + 0.006, EDGE_MARK);
    addFlat(start + 0.05, start + 0.09, top + 0.006, ROUGH_STRIP);
    if (step === 0 || step === count - 1) addFlat(start, start + 0.12, top + 0.01, YELLOW_MARK);
  }
  const landing = crossingFace(frame, [-LANDING_M, 0], across, [startHeight + 0.004, startHeight + 0.004]);
  faces.add(materials.floor, landing, undefined, pictureArea(0, 0, 1, 0.4));
}

function drawEscalatorRails({ shapes }: Site, { frame, length, startHeight, endHeight }: Strip): void {
  const along: Range = [0, length];
  const railHeights: Range = [startHeight + 0.95, endHeight + 0.95];
  const rails = [-0.83, 0, 0.83];
  for (const across of rails)
    for (const side of [-0.04, 0.04])
      shapes.plain(0x8fa3a8, ...sideFace(frame, along, across + side, [startHeight, endHeight], railHeights));
  for (const across of rails)
    shapes.plain(DARK_RUBBER, ...crossingFace(frame, along, [across - 0.07, across + 0.07], railHeights));
}
