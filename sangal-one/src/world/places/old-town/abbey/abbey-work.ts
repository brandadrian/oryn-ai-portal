import type { Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { EastSite } from '../east-tools';
import { LocalFrame } from './local-frame';
import type { Sculptor } from './sculptor';
import type { ShapedFaces } from './shaped-faces';

/** Everything the buildings of the abbey draw with */
export interface AbbeyWork {
  site: EastSite;
  sculptor: Sculptor;
  faces: ShapedFaces;
}

export const frameAt = (
  { site, faces }: AbbeyWork,
  place: { x: number; z: number; turn: number },
): LocalFrame => new LocalFrame(site.batch, faces, [place.x, place.z, place.turn]);

type Corners = [Position, Position, Position];

/** Measured face: the picture lies flat on the ground or upright on the wall, `scale` metres per picture */
export function drawMeasuredFace(
  work: AbbeyWork,
  material: Material,
  [corners, normal]: readonly [Corners, readonly number[]],
  scale = 3,
): void {
  const [nx = 0, , nz = 0] = normal;
  const flat = Math.hypot(nx, nz);
  const uvs =
    flat < 0.02
      ? corners.flatMap(([x, , z]) => [x / scale, z / scale])
      : corners.flatMap(([x, y, z]) => [(x * nz - z * nx) / flat / scale, y / Math.max(flat, 0.3) / scale]);
  work.site.batch.triangle(material, corners, uvs);
}

/** Turns a place of the city into a place of a frame at x, z with the turn `turn` */
export const intoFrame =
  ({ x: frameX, z: frameZ, turn }: { x: number; z: number; turn: number }) =>
  ([x, y, z]: readonly number[]): Position => [
    ((x ?? 0) - frameX) * Math.cos(turn) - ((z ?? 0) - frameZ) * Math.sin(turn),
    y ?? 0,
    ((x ?? 0) - frameX) * Math.sin(turn) + ((z ?? 0) - frameZ) * Math.cos(turn),
  ];
