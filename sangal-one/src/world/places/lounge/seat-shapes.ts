import { CatmullRomCurve3, Vector3 } from 'three';
import type { Ring, SoftMesh } from './soft-mesh';

export type Outline = [x: number, z: number][];
/** Bump on a seat: x, z, height and radius */
export type Bump = readonly [x: number, z: number, height: number, radius: number];
export type GroundAt = (x: number, z: number) => number;

/** Smooth closed outline through the given corners */
export function roundOutline(points: readonly (readonly [number, number])[], count = 44): Outline {
  return new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.5,
  )
    .getSpacedPoints(count)
    .slice(0, count)
    .map((point) => [point.x, point.z]);
}

/** Along a line from `from`, then to the left */
function lineFrame([fromX, fromZ]: readonly [number, number], [toX, toZ]: readonly [number, number]) {
  const length = Math.hypot(toX - fromX, toZ - fromZ);
  const [cosine, sine] = [(toX - fromX) / length, (toZ - fromZ) / length];
  const at = (along: number, across: number): [number, number] => [
    fromX + along * cosine - across * sine,
    fromZ + along * sine + across * cosine,
  ];
  return { length, at };
}

/** Outline of a lounger from one end to the other with different half widths */
export function capsuleOutline(
  from: readonly [number, number],
  to: readonly [number, number],
  [start = 0, end = 0, middle = (start + end) / 2]: readonly number[],
): Outline {
  const { length, at } = lineFrame(from, to);
  return roundOutline([
    at(-start * 0.75, 0),
    at(-start * 0.3, start * 0.8),
    at(length * 0.25, start),
    at(length * 0.5, middle),
    at(length * 0.75, end),
    at(length + end * 0.3, end * 0.8),
    at(length + end * 0.75, 0),
    at(length + end * 0.3, -end * 0.8),
    at(length * 0.75, -end),
    at(length * 0.5, -middle * 0.85),
    at(length * 0.25, -start),
    at(-start * 0.3, -start * 0.8),
  ]);
}

/** Outline of a straight bench with rounded corners */
export function blockOutline(
  from: readonly [number, number],
  to: readonly [number, number],
  width: number,
  corner = 0.25,
): Outline {
  const { length, at } = lineFrame(from, to);
  const steps = Math.max(4, Math.round(length / 1.4));
  const outline: Outline = [];
  for (let i = 0; i <= steps; i++) outline.push(at(corner + ((length - 2 * corner) * i) / steps, width / 2));
  outline.push(at(length, width / 2 - corner), at(length, -width / 2 + corner));
  for (let i = steps; i >= 0; i--) outline.push(at(corner + ((length - 2 * corner) * i) / steps, -width / 2));
  outline.push(at(0, -width / 2 + corner), at(0, width / 2 - corner));
  return outline;
}

const WALL_PROFILE = [
  [1.015, 0],
  [1, 0.06],
  [1, 0.85],
  [0.985, 0.97],
  [0.95, 1],
  [0.5, 1],
  [0.02, 1],
] as const;
const BASIN_PROFILE = [
  [-0.04, 0],
  [0.13, 0.1],
  [0.13, 0.38],
  [0.03, 0.6],
  [0, 0.78],
  [0.05, 0.93],
  [0.16, 1],
  [0.36, 1],
  [0.5, 0.96],
  [0.56, 0.82],
  [0.58, 0.4],
] as const;
const SEAT_PROFILE = [
  [-0.03, 0],
  [0.16, 0.09],
  [0.16, 0.34],
  [0.04, 0.58],
  [0, 0.76],
  [0.05, 0.92],
  [0.16, 1],
  [0.34, 1.01],
] as const;
const SEAT_RINGS = [0.86, 0.72, 0.58, 0.44, 0.3, 0.16, 0.02];

/** How a seat is shaped: `basin` is hollow inside, `wall` has straight sides and a flat top */
export interface Seat {
  outline: Outline;
  height: number;
  bumps?: readonly Bump[];
  isBasin?: boolean;
  isWall?: boolean;
}

const middleOf = (outline: Outline): [number, number] => [
  outline.reduce((sum, point) => sum + point[0], 0) / outline.length,
  outline.reduce((sum, point) => sum + point[1], 0) / outline.length,
];

function addWall(
  mesh: SoftMesh,
  groundAt: GroundAt,
  { outline, height }: Seat,
  [middleX, middleZ]: [number, number],
): void {
  const rings = WALL_PROFILE.map(([share, up]) =>
    outline.map(([x, z]): [number, number, number] => {
      const distance = Math.hypot(x - middleX, z - middleZ);
      const scale =
        share < 0.9 ? share : Math.max(0, 1 - (1 - share) * Math.max(1, Math.min(2.4, 4.4 / distance)));
      const [px, pz] = [middleX + (x - middleX) * scale, middleZ + (z - middleZ) * scale];
      return [px, groundAt(px, pz) + 0.02 + up * height, pz];
    }),
  );
  mesh.add(rings, true);
}

/** The outline moved inwards by `distance` metres */
function inset(outline: Outline, distance: number, turn: number): Outline {
  const count = outline.length;
  return outline.map(([x, z], i) => {
    const [bx, bz] = outline[(i + count - 1) % count] ?? [0, 0];
    const [ax, az] = outline[(i + 1) % count] ?? [0, 0];
    const [dx, dz] = [ax - bx, az - bz];
    const length = Math.hypot(dx, dz) || 1;
    return [x - (dz / length) * distance * turn, z + (dx / length) * distance * turn];
  });
}

/** Furniture from an outline: a hollow at the foot, a seat with bumps on top. Returns its middle. */
export function addSeat(mesh: SoftMesh, groundAt: GroundAt, seat: Seat): [number, number] {
  const { outline, height, bumps = [] } = seat;
  const middle = middleOf(outline);
  if (seat.isWall) {
    addWall(mesh, groundAt, seat, middle);
    return middle;
  }
  const heightAt = (x: number, z: number) =>
    height +
    bumps.reduce(
      (sum, [px, pz, bump, radius]) =>
        sum + bump * Math.exp(-Math.pow(((x - px) ** 2 + (z - pz) ** 2) / radius / radius, 1.9)),
      0,
    );
  const count = outline.length;
  const area = outline.reduce((sum, point, i) => {
    const next = outline[(i + 1) % count] ?? [0, 0];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0);
  const turn = area > 0 ? 1 : -1;
  const lift = ([px, pz]: [number, number], share: number): [number, number, number] => [
    px,
    groundAt(px, pz) + 0.02 + share * heightAt(px, pz),
    pz,
  ];
  const rings: Ring[] = (seat.isBasin ? BASIN_PROFILE : SEAT_PROFILE).map(([distance, share]) =>
    inset(outline, distance, turn).map((point) => lift(point, share)),
  );
  if (!seat.isBasin) {
    const inner = inset(outline, 0.34, turn);
    for (const share of SEAT_RINGS)
      rings.push(
        inner.map(([x, z]) =>
          lift([middle[0] + (x - middle[0]) * share, middle[1] + (z - middle[1]) * share], 1),
        ),
      );
  }
  mesh.add(rings, true);
  return middle;
}
