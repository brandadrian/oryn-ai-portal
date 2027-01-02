// The old town was measured more finely than the districts around it. It is always loaded, the districts come in tiles
export const OLD_TOWN = { minX: -345, maxX: 225, minZ: -415, maxZ: 254 } as const;

export type GroundPoint = readonly [x: number, z: number];

export const isInOldTown = (x: number, z: number): boolean =>
  x >= OLD_TOWN.minX && x <= OLD_TOWN.maxX && z >= OLD_TOWN.minZ && z <= OLD_TOWN.maxZ;

/** Nearest place inside the old town. */
export const nearestInOldTown = (x: number, z: number): GroundPoint => [
  Math.max(OLD_TOWN.minX, Math.min(OLD_TOWN.maxX, x)),
  Math.max(OLD_TOWN.minZ, Math.min(OLD_TOWN.maxZ, z)),
];

/** Metres to the edge of the old town, 0 inside. */
export const distanceToOldTown = (x: number, z: number): number =>
  Math.hypot(
    Math.max(0, OLD_TOWN.minX - x, x - OLD_TOWN.maxX),
    Math.max(0, OLD_TOWN.minZ - z, z - OLD_TOWN.maxZ),
  );

type Axis = 0 | 1;
/** Axis, place of the edge, and the side on which the old town lies */
const EDGES: readonly (readonly [axis: Axis, edge: number, side: 1 | -1])[] = [
  [0, OLD_TOWN.minX, 1],
  [0, OLD_TOWN.maxX, -1],
  [1, OLD_TOWN.minZ, 1],
  [1, OLD_TOWN.maxZ, -1],
];

function crossingWith(from: GroundPoint, to: GroundPoint, axis: Axis, edge: number): GroundPoint {
  const share = (edge - from[axis]) / (to[axis] - from[axis]);
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** Cuts a line, or with `isClosed` an area, at the edges of the old town. */
export function clipToOldTown(line: readonly GroundPoint[], isClosed = false): GroundPoint[] {
  let points = [...line];
  for (const [axis, edge, side] of EDGES) {
    const clipped: GroundPoint[] = [];
    const isInside = (point: GroundPoint) => (point[axis] - edge) * side >= 0;
    for (const [index, point] of points.entries()) {
      const next = points[(index + 1) % points.length] ?? point;
      if (isInside(point)) clipped.push(point);
      const hasNext = isClosed || index < points.length - 1;
      if (hasNext && isInside(point) !== isInside(next)) clipped.push(crossingWith(point, next, axis, edge));
    }
    points = clipped;
  }
  return points;
}
