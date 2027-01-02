import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { ColoredFaces } from '../place-kit/colored-faces';
import type { Solid } from '../place-kit/district-tile';

/**
 * Axes of the main building of the university: u along the south-east front to the north-east,
 * v away from the front to the park, zero at the east corner.
 */
export const campusAt = (along: number, away: number): [x: number, z: number] => [
  -165.1 + along * 0.635 + away * 0.772,
  -789.8 - along * 0.772 + away * 0.635,
];

/** Direction of the front of the main building */
export const CAMPUS_TURN = Math.atan2(0.772, 0.635);
/** Height of the terrace in front of the main building */
export const TERRACE_TOP = 70.55;
export const CONCRETE_COLOR = 0xd9d5cb;
export const HSG_GREEN = 0x00713d;
const PICTURE_M = 4;

/** Rectangle in campus axes: from u, to u, from v, to v */
export type CampusArea = readonly [u0: number, u1: number, v0: number, v1: number];

/** Concrete body with the pattern of its formwork, heights absolute */
export function drawBlock(
  faces: ColoredFaces,
  [u0, u1, v0, v1]: CampusArea,
  [bottom, top]: readonly [number, number],
  { material, color = CONCRETE_COLOR }: { material: Material; color?: number },
): void {
  const corners = (
    [
      [u0, v1],
      [u1, v1],
      [u1, v0],
      [u0, v0],
    ] as const
  ).map(([along, away]) => campusAt(along, away));
  const lengths = [u1 - u0, v1 - v0, u1 - u0, v1 - v0];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i] ?? [0, 0];
    const [bx, bz] = corners[(i + 1) % 4] ?? [0, 0];
    const across = (lengths[i] ?? 0) / PICTURE_M;
    faces.quad(
      material,
      color,
      [
        [ax, bottom, az],
        [bx, bottom, bz],
        [bx, top, bz],
        [ax, top, az],
      ],
      [
        [0, bottom / PICTURE_M],
        [across, bottom / PICTURE_M],
        [across, top / PICTURE_M],
        [0, top / PICTURE_M],
      ],
    );
  }
  faces.quad(
    material,
    color,
    corners.map(([x, z]): Position => [x, top, z]) as [Position, Position, Position, Position],
    [
      [0, 0],
      [(u1 - u0) / PICTURE_M, 0],
      [(u1 - u0) / PICTURE_M, (v1 - v0) / PICTURE_M],
      [0, (v1 - v0) / PICTURE_M],
    ],
  );
}

/** Obstacle in the shape of a campus rectangle */
export function solidOf([u0, u1, v0, v1]: CampusArea): Solid {
  const points = [campusAt(u0, v0), campusAt(u1, v0), campusAt(u1, v1), campusAt(u0, v1)];
  const xs = points.map(([x]) => x);
  const zs = points.map(([, z]) => z);
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), points.flat()];
}
