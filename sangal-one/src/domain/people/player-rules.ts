/** A corner of an outline: [x, z]. */
export type Corner = readonly [number, number];

/** Is the point inside the outline? Crossing count along the x axis. */
export function isInsideOutline(x: number, z: number, outline: readonly Corner[]): boolean {
  let isInside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ux, uz] = outline[i] ?? [0, 0];
    const [rx, rz] = outline[j] ?? [0, 0];
    if (uz > z !== rz > z && x < ((rx - ux) * (z - uz)) / (rz - uz) + ux) isInside = !isInside;
  }
  return isInside;
}

/** A place on the tour in the shape the game uses: [x, z, name, tag, angle, pitch]. */
export type TourStop = readonly [number, number, string, number, number, number];
export type RoundObstacle = [number, number, number];

export function tourStopsFrom(
  stops: readonly { x: number; z: number; name: string; tag: number; angle: number; pitch: number }[],
): TourStop[] {
  return stops.map((stop) => [stop.x, stop.z, stop.name, stop.tag, stop.angle, stop.pitch]);
}

export function obstaclesFrom(items: readonly { x: number; z: number; radius: number }[]): RoundObstacle[] {
  return items.map((item) => [item.x, item.z, item.radius]);
}
