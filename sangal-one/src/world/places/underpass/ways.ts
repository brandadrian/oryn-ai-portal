// Stairs and ramps between the underpass and the ground
import { stripHeightAt } from '../../../domain/levels/level-map';
import { groundBeside, type Way } from '../../../domain/underpass/layout';
import { pictureArea } from '../../building-kit/face-batch';
import { crossingFace, piecesOf, sideFace, type Range } from '../../building-kit/line-faces';
import { drawLamp } from './lights';
import { drawFrontParapet, drawSideParapet, type Side } from './parapets';
import { drawHangingSign, signSize } from './signs';
import { ROOF_COLOR, type Site } from './site';
import { drawSurface } from './stairs';
import { drawWall } from './walls';

const SIDES: readonly Side[] = [-1, 1];
const HANDRAIL_COLOR = 0x9aa3a6;
const HANDRAIL_TOP_COLOR = 0xc3cacc;
const HANDRAIL_HALF_M = 0.022;
const HOLDER_COLOR = 0x6a7276;
const MAX_SIGN_HALF_WIDTH = 1.5;

export function drawWay(site: Site, way: Way): void {
  drawSurface(site, way);
  for (const side of SIDES) {
    drawSideWalls(site, way, side);
    drawHandrails(site, way, side);
    if (way.isOpen) drawSideParapet(site, way, side);
  }
  drawCeiling(site, way);
  if (way.isOpen) drawFrontParapet(site, way);
  drawSigns(site, way);
}

/** Up to the ceiling in the covered part, up to the ground in the open one. */
function drawSideWalls(site: Site, way: Way, side: Side): void {
  const { strip, content, isOpen } = way;
  const { frame, length, halfWidth } = strip;
  const covered = isOpen ? Math.max(0, Math.min(length, content.openFrom)) : length;
  const pointAt = (along: number) => frame.pointAt(along, side * halfWidth);
  const heightAt = (along: number) => stripHeightAt(strip, along);
  if (covered > 0.1)
    drawWall(site, {
      from: pointAt(0),
      to: pointAt(covered),
      floor: strip,
      bottom: heightAt,
      top: (along) => heightAt(along) + site.content.height,
      color: ROOF_COLOR,
    });
  if (!isOpen) return;
  drawWall(site, {
    from: pointAt(covered),
    to: pointAt(length),
    floor: strip,
    bottom: (along) => heightAt(along + covered),
    top: (along) => Math.max(groundBeside(way, along + covered), heightAt(along + covered)) + 0.12,
    color: 0xffffff,
  });
}

function drawHandrails({ shapes }: Site, { strip }: Way, side: Side): void {
  const across = side * (strip.halfWidth - 0.09);
  for (const along of piecesOf(0, strip.length, 2, 0.1)) {
    const [start, end] = [stripHeightAt(strip, along[0]), stripHeightAt(strip, along[1])];
    for (const height of [0.9, 0.65]) {
      const bottom: Range = [start + height, end + height];
      const top: Range = [bottom[0] + 0.05, bottom[1] + 0.05];
      shapes.plain(HANDRAIL_COLOR, ...sideFace(strip.frame, along, across, bottom, top));
      shapes.plain(
        HANDRAIL_TOP_COLOR,
        ...crossingFace(strip.frame, along, [across - HANDRAIL_HALF_M, across + HANDRAIL_HALF_M], top),
      );
      // Holder on the wall
      const wall = side * strip.halfWidth;
      shapes.plain(
        HOLDER_COLOR,
        ...crossingFace(strip.frame, [along[0], along[0] + 0.05], [across, wall], [bottom[0], bottom[0]]),
      );
    }
  }
}

function drawCeiling(site: Site, { strip, content }: Way): void {
  const { frame, halfWidth } = strip;
  const roofAt = (along: number) => stripHeightAt(strip, along) + site.content.height;
  for (const along of piecesOf(-strip.before, content.openFrom, 2)) {
    const [start, end] = along;
    const middle = (start + end) / 2;
    drawLamp(site, frame.at(middle, 0, roofAt(middle) - 0.015), 0.13);
    site.faces.add(
      site.materials.roof,
      crossingFace(frame, along, [-halfWidth, halfWidth], [roofAt(start), roofAt(end)]),
      ROOF_COLOR,
      pictureArea(0, start / 3, halfWidth / 1.5, end / 3),
    );
  }
}

function drawSigns(site: Site, way: Way): void {
  const { frame, halfWidth, startHeight } = way.strip;
  const { sign, openFrom } = way.content;
  const { height, returnSign } = site.content;
  drawHangingSign(site, frame.shifted(-0.45), {
    front: sign,
    back: returnSign,
    height: startHeight + height - 0.27,
    halfWidth: Math.min(MAX_SIGN_HALF_WIDTH, halfWidth),
  });
  if (!way.isOpen) return;
  // Above the opening, for everyone who comes from outside
  site.shapes.panel(
    frame.shifted(openFrom).reversed(),
    groundBeside(way, openFrom) + 0.64,
    signSize(Math.min(MAX_SIGN_HALF_WIDTH, halfWidth - 0.1)),
    site.materials.signs.sign({ ...returnSign, left: `↓  ${returnSign.left}` }),
  );
}
