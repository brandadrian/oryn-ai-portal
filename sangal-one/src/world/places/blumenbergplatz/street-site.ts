import { CylinderGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import type { Position } from '../../../shared/geometry';
import type { BodyCollector } from '../../building-kit/body-collector';
import type { GroundHeight } from '../../building-kit/batch-meshes';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { Pair } from './levels';

export const STEEL = 0x6d7478;
export const DARK = 0x23282b;
const THIN_M = 0.03;
const MAST_FOOT = { below: 0.2, up: 0.08, widthPerRadius: 3.4, height: 0.16, obstacle: 0.16 };

/** Everything that the things along the streets are drawn with */
export interface StreetSite {
  tools: PlaceTools;
  batch: CityBatch;
  /** All bodies of the place in one mesh */
  body: BodyCollector;
  /** Ground with the level areas at the walls */
  groundAt: GroundHeight;
}

/** Direction of a thing that looks along (x, z) */
export const turnOf = ([x, z]: Pair): number => Math.atan2(x, z);

/** Tube from one place to another */
export function drawTube(
  site: StreetSite,
  [from, to]: readonly [Position, Position],
  radius: number,
  color: number,
): void {
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const direction = end.clone().sub(start);
  const length = direction.length();
  site.body.moveTo([0, 0, 0]);
  site.body.addWith(
    new CylinderGeometry(radius, radius, length, radius < THIN_M ? 3 : 7),
    color,
    new Matrix4().compose(
      start.add(end).multiplyScalar(0.5),
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize()),
      new Vector3(1, 1, 1),
    ),
  );
}

export interface MastLook {
  height: number;
  radius?: number;
  color?: number;
}

/** Upright mast with a round foot, returns the height of the ground at it */
export function drawMast(
  site: StreetSite,
  [x, z]: Pair,
  { height, radius = 0.07, color = STEEL }: MastLook,
): number {
  const y = site.groundAt(x, z);
  drawTube(
    site,
    [
      [x, y - MAST_FOOT.below, z],
      [x, y + height, z],
    ],
    radius,
    color,
  );
  site.body.moveTo([x, y, z]).add('column', color, [0, MAST_FOOT.up, 0], {
    size: [radius * MAST_FOOT.widthPerRadius, MAST_FOOT.height, radius * MAST_FOOT.widthPerRadius],
  });
  site.tools.addObstacle({ x, z }, MAST_FOOT.obstacle);
  return y;
}
