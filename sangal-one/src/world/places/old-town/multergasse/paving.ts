import type { Material, Texture } from 'three';
import type { Position } from '../../../../shared/geometry';
import { colorNumber, type Span } from '../../../building-kit/wall-frame';
import { createSurface } from '../../../rendering/materials';
import { addGrain, paintTexture } from '../../../rendering/canvas-texture';
import type { MultergasseSite } from './site';

type Axis = readonly (readonly [x: number, z: number])[];
const PICTURE_M = 4;

/** Band along the axis of the street from `from` to `to` metres to the right of it */
function drawStrip(
  site: MultergasseSite,
  material: Material,
  points: Axis,
  [from, to]: Span,
  lift: number,
): void {
  const edges = points.map(([x, z], index): [Position, Position] => {
    const [beforeX, beforeZ] = points[Math.max(0, index - 1)] ?? [x, z];
    const [afterX, afterZ] = points[Math.min(points.length - 1, index + 1)] ?? [x, z];
    const length = Math.hypot(afterX - beforeX, afterZ - beforeZ);
    const sideX = -(afterZ - beforeZ) / length;
    const sideZ = (afterX - beforeX) / length;
    return [
      [x + sideX * from, lift, z + sideZ * from],
      [x + sideX * to, lift, z + sideZ * to],
    ];
  });
  for (let index = 1; index < edges.length; index++) {
    const [startLeft, startRight] = edges[index - 1] ?? [];
    const [endLeft, endRight] = edges[index] ?? [];
    if (!startLeft || !startRight || !endLeft || !endRight) continue;
    const length = Math.hypot(endLeft[0] - startLeft[0], endLeft[2] - startLeft[2]);
    site.batch.quad(
      material,
      [startLeft, endLeft, endRight, startRight],
      length / PICTURE_M,
      Math.abs(to - from) / PICTURE_M,
    );
  }
}

function createGroundMaterial(map: Texture, color: string, offset: number): Material {
  const material = createSurface(map, colorNumber(color));
  material.userData.ground = true;
  material.polygonOffset = true;
  material.polygonOffsetFactor = offset;
  material.polygonOffsetUnits = offset;
  return material;
}

/** Asphalt from wall to wall with two rows of light granite */
export function drawPaving(site: MultergasseSite): void {
  const { fromPoint, toPoint, halfWidth, color, gutterOffset, gutterWidth, gutterColor } =
    site.street.asphalt;
  const { random } = site.tools;
  const points = site.street.axis.slice(fromPoint, toPoint + 1);
  const asphaltPicture = paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#f0f0f0');
    addGrain(context, 40, random);
  });
  const granitePicture = paintTexture(256, 64, (context, fill) => {
    fill(0, 0, 256, 64, '#8c8880');
    for (let stoneX = 0; stoneX < 256; stoneX += 64) fill(stoneX + 2, 0, 60, 64, '#f6f4ee');
    addGrain(context, 18, random);
  });
  drawStrip(site, createGroundMaterial(asphaltPicture, color, -6), points, [-halfWidth, halfWidth], 0.02);
  const granite = createGroundMaterial(granitePicture, gutterColor, -7);
  for (const side of [-1, 1])
    drawStrip(
      site,
      granite,
      points,
      [side * gutterOffset - gutterWidth / 2, side * gutterOffset + gutterWidth / 2],
      0.03,
    );
}
