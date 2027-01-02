import type { BusesContent } from '../../content/schemas/buses';

/** A bus stop on a line with its distance from the start of the line */
export interface LineStop {
  name: string;
  x: number;
  z: number;
  at: number;
}

/** A bus line as a path of points with the distance from the start to every point */
export interface BusLine {
  ref: string;
  destination: string;
  colour: string;
  x: number[];
  z: number[];
  at: number[];
  stops: LineStop[];
}

/** The closest place of a line to a given place and how far that place is from the start of the line */
export interface LineSpot {
  /** Distance of the place to the line */
  gap: number;
  at: number;
}

/** Path of a line from the first point and the steps, in metres */
function unpackPath(path: readonly number[]): Pick<BusLine, 'x' | 'z' | 'at'> {
  const x = [path[0] ?? 0];
  const z = [path[1] ?? 0];
  const at = [0];
  for (let i = 2; i < path.length; i += 2) {
    const last = x.length - 1;
    const stepX = path[i] ?? 0;
    const stepZ = path[i + 1] ?? 0;
    x.push((x[last] ?? 0) + stepX);
    z.push((z[last] ?? 0) + stepZ);
    at.push((at[last] ?? 0) + Math.hypot(stepX, stepZ));
  }
  return { x, z, at };
}

/** A big reach: the whole line counts */
const WHOLE_LINE = 1e5;
/** A segment only counts if the bus drives along it: share of the segment length that must point the same way */
const SAME_WAY = 0.55;

type Path = Pick<BusLine, 'x' | 'z' | 'at'>;
interface Place {
  x: number;
  z: number;
  heading?: number | null;
}

const value = (values: readonly number[], i: number): number => values[i] ?? 0;

/** A bus drives along a segment if it points mostly the same way */
const leadsTheWay = (dx: number, dz: number, length: number, heading: number | null): boolean =>
  heading === null || dx * Math.sin(heading) - dz * Math.cos(heading) >= length * SAME_WAY;

/** The closest place of one segment of the path to a place, if the bus may drive along it */
function segmentSpot(line: Path, i: number, place: Place): LineSpot | null {
  const before = value(line.at, i - 1);
  const length = value(line.at, i) - before;
  const dx = value(line.x, i) - value(line.x, i - 1);
  const dz = value(line.z, i) - value(line.z, i - 1);
  if (!length || !leadsTheWay(dx, dz, length, place.heading ?? null)) return null;
  const startX = value(line.x, i - 1);
  const startZ = value(line.z, i - 1);
  const share = Math.max(
    0,
    Math.min(1, ((place.x - startX) * dx + (place.z - startZ) * dz) / (length * length)),
  );
  return {
    gap: Math.hypot(startX + dx * share - place.x, startZ + dz * share - place.z),
    at: before + length * share,
  };
}

/**
 * The closest place of the line to (x, z). With a heading only segments count that lead that way,
 * `from` and `reach` limit the search to a part of the line.
 */
export function spotOnLine(
  line: Path,
  place: Place,
  range: { from: number; reach: number } = { from: -1, reach: WHOLE_LINE },
): LineSpot {
  let best: LineSpot = { gap: 1e9, at: 0 };
  for (let i = 1; i < line.x.length; i++) {
    if ((line.at[i] ?? 0) < range.from || (line.at[i - 1] ?? 0) > range.from + range.reach) continue;
    const spot = segmentSpot(line, i, place);
    if (spot && spot.gap < best.gap) best = spot;
  }
  return best;
}

/** Lines with their stops in the order of the line. Every stop is placed at the closest spot after the one before. */
export function createBusLines(content: BusesContent): BusLine[] {
  return content.lines.map((line) => {
    const path = unpackPath(line.path);
    let from = 0;
    const stops = line.stops.map((number) => {
      const stop = content.stops[number] ?? { name: '', x: 0, z: 0 };
      const spot = spotOnLine(path, stop, { from, reach: WHOLE_LINE });
      from = spot.at;
      return { name: stop.name, x: stop.x, z: stop.z, at: spot.at };
    });
    return { ref: line.ref, destination: line.destination, colour: line.colour, ...path, stops };
  });
}

/** Lines a bus of a kind can run at a place and heading, with the spot on them; none if it is the wrong street. */
export function fittingLines(
  lines: readonly BusLine[],
  kinds: BusesContent['kinds'],
  kind: keyof BusesContent['kinds'],
  place: { x: number; z: number; heading: number },
  reach = 9,
): { line: BusLine; spot: LineSpot }[] {
  const near = (allowed: (ref: string) => boolean): { line: BusLine; spot: LineSpot }[] =>
    lines
      .filter((line) => allowed(line.ref))
      .map((line) => ({ line, spot: spotOnLine(line, place) }))
      .filter(({ spot }) => spot.gap < reach);
  const own = near((ref) => kinds[kind].includes(ref));
  // A bus of the city may help out on any city line
  if (!own.length && kind !== 'post') return near((ref) => !kinds.post.includes(ref));
  return own;
}

/** The next stop for a bus whose front is at `at` on the line: not the one just served. */
export function nextLineStop(
  line: BusLine,
  state: { at: number; served: LineStop | null },
  halfLength: number,
): LineStop | undefined {
  return line.stops.find((stop) => stop !== state.served && stop.at > state.at + halfLength - 9);
}

/** A road that leads away from a crossing, described by its first and last point and a middle direction. */
export interface Exit {
  x: ArrayLike<number>;
  z: ArrayLike<number>;
  n: number;
}

/** Penalty for an exit that leaves the line far behind, in metres */
const LEAVES_LINE = 60;
/** An exit further than this from the line counts as leaving it */
const FAR_FROM_LINE = 500;

/** How far an exit leads away from the line: its middle counts, a far exit is measured by its end. */
function exitGap(line: BusLine, exit: Exit, at: number): number {
  const i = exit.n >> 1;
  const j = Math.min(exit.n - 1, i + 1);
  const heading = Math.atan2((exit.x[j] ?? 0) - (exit.x[i] ?? 0), -((exit.z[j] ?? 0) - (exit.z[i] ?? 0)));
  const spot = spotOnLine(
    line,
    { x: exit.x[i] ?? 0, z: exit.z[i] ?? 0, heading },
    { from: at - 30, reach: 400 },
  );
  if (spot.gap <= FAR_FROM_LINE) return spot.gap;
  const last = exit.n - 1;
  const end = { x: exit.x[last] ?? 0, z: exit.z[last] ?? 0 };
  return LEAVES_LINE + spotOnLine(line, end, { from: at - 30, reach: 600 }).gap;
}

/** At a crossing: the exit that keeps the bus on its line, or as near to it as possible. */
export function exitToFollow<Item extends { next?: Exit } & Exit>(
  line: BusLine,
  at: number,
  exits: readonly Item[],
): Item | null {
  let best: Item | null = null;
  let least = Infinity;
  for (const item of exits) {
    const gap = exitGap(line, item.next ?? item, at);
    if (gap < least) {
      least = gap;
      best = item;
    }
  }
  return best;
}
