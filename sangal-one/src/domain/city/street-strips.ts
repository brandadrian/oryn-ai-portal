// Streets with sharp edges near the player: carriageway, kerbs, sidewalks, paths and the line in the middle
import type { Point } from '../../shared/geometry';
import {
  KINDS_WITH_CENTRE_LINE,
  KINDS_WITH_SIDEWALK,
  ROAD_LOOKS,
  roadKindOf,
  UNKNOWN_ROAD,
} from './road-kinds';
import { roundCorners, splitLine } from './smooth-line';

export interface StreetWay {
  kind: string;
  isOneWay: boolean;
  /** Middle of the way in metres */
  line: readonly Point[];
}

/** Colour to the corners of its triangles: x, y, z, x, y, z, ... */
export type Strips = Map<string, number[]>;

export interface StripWorld {
  heightAt: (x: number, z: number) => number;
  /** Places that draw their own ground */
  isLeftOut: (x: number, z: number) => boolean;
}

/** Ways without cars: one flat strip without kerbs */
const NARROW_KINDS: ReadonlySet<string> = new Set([
  'pedestrian',
  'footway',
  'path',
  'track',
  'cycleway',
  'steps',
]);
/** One asphalt for all streets with cars, so that no patches show where they meet */
const ASPHALT = '#6a6865';
const SIDEWALK = { width: 2, color: '#a7a196' };
const KERB = { width: 0.16, color: '#cdc8be', face: '#a8a399' };
const CENTRE = { halfWidth: 0.08, color: '#e9e6dc', dash: 3, gap: 4 };
/** Metres above the ground. The layers lie over each other where ways cross. */
const LIFT = { path: 0.03, road: 0.05, line: 0.06, sidewalk: 0.1, kerb: 0.115 };
const WIDTH_LIFT = 0.0012;
const STEP_M = 1.5;
/** Wider ways follow the ground with further rows of corners, so that no hump shows through */
const WIDEST_STRIP_M = 1.4;

interface Way {
  kind: string;
  half: number;
  color: string;
  isOneWay: boolean;
  points: Point[];
  /** To the right of every point, one metre long or a little more in bends */
  sides: Point[];
}

/** Sideways from every point. In a bend it is longer, so that the strip keeps its width. */
function sidesOf(points: readonly Point[]): Point[] {
  const normal = (from: Point, to: Point): Point => {
    const length = Math.hypot(to.x - from.x, to.z - from.z) || 1;
    return { x: -(to.z - from.z) / length, z: (to.x - from.x) / length };
  };
  return points.map((point, i) => {
    const before = normal(points[i - 1] ?? point, points[i - 1] ? point : (points[i + 1] ?? point));
    const after = points[i + 1] ? normal(point, points[i + 1] ?? point) : before;
    const [x, z] = [before.x + after.x, before.z + after.z];
    const length = Math.hypot(x, z) || 1;
    const stretch = Math.max(0.6, (x * before.x + z * before.z) / length);
    return { x: x / length / stretch, z: z / length / stretch };
  });
}

function prepare({ kind: raw, isOneWay, line }: StreetWay): Way {
  const kind = roadKindOf(raw);
  const [width, own] = ROAD_LOOKS[kind] ?? UNKNOWN_ROAD;
  const color = NARROW_KINDS.has(kind) ? own : ASPHALT;
  const points = splitLine(roundCorners(line), STEP_M);
  return { kind, half: width / 2, color, isOneWay, points, sides: sidesOf(points) };
}

const distanceToSegment = (x: number, z: number, from: Point, to: Point): number => {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const share = Math.max(0, Math.min(1, ((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - from.x - dx * share, z - from.z - dz * share);
};

const isCloserThan = (x: number, z: number, way: Way, distance: number): boolean =>
  way.points.some((point, i) => {
    const next = way.points[i + 1];
    return next !== undefined && distanceToSegment(x, z, point, next) < distance;
  });

/** On the inside of a sharp bend a strip would fold over itself and end up closer to its street than meant */
const FOLD_SHARE = 0.97;

/** Offset to the right of the middle and height above the ground, of both edges of a strip */
type Section = readonly [fromOffset: number, fromLift: number, toOffset: number, toLift: number];

class StripBuilder {
  readonly strips: Strips = new Map();

  constructor(readonly world: StripWorld) {}

  add(color: string, corners: readonly (readonly [x: number, z: number, lift: number])[]): void {
    let list = this.strips.get(color);
    if (!list) this.strips.set(color, (list = []));
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, z, lift] = corners[i] ?? [0, 0, 0];
      list.push(x, this.world.heightAt(x, z) + lift, z);
    }
  }

  /** The piece of a strip between the points `i` and `i + 1`, left out where `isHidden` says so. */
  piece(
    way: Way,
    i: number,
    color: string,
    section: Section,
    isHidden?: (x: number, z: number, offset: number) => boolean,
  ) {
    const [from, to] = [way.points[i], way.points[i + 1]];
    const [fromSide, toSide] = [way.sides[i], way.sides[i + 1]];
    if (!from || !to || !fromSide || !toSide) return;
    const [left, leftLift, right, rightLift] = section;
    const middle = (left + right) / 2;
    const [x, z] = [
      (from.x + to.x + (fromSide.x + toSide.x) * middle) / 2,
      (from.z + to.z + (fromSide.z + toSide.z) * middle) / 2,
    ];
    if (this.world.isLeftOut(x, z) || isHidden?.(x, z, Math.abs(middle))) return;
    const corner = (point: Point, side: Point, offset: number, lift: number) =>
      [point.x + side.x * offset, point.z + side.z * offset, lift] as const;
    this.add(color, [
      corner(from, fromSide, left, leftLift),
      corner(to, toSide, left, leftLift),
      corner(to, toSide, right, rightLift),
      corner(from, fromSide, right, rightLift),
    ]);
  }
}

function drawCarriageway(builder: StripBuilder, way: Way): void {
  // Where two streets cross, the wider one lies a hair higher, otherwise both would flicker
  const lift = (NARROW_KINDS.has(way.kind) ? LIFT.path : LIFT.road) + way.half * WIDTH_LIFT;
  const parts = Math.ceil((way.half * 2) / WIDEST_STRIP_M);
  const edges = Array.from({ length: parts + 1 }, (_, i) => -way.half + (way.half * 2 * i) / parts);
  for (let i = 0; i < way.points.length - 1; i++)
    for (let part = 1; part < edges.length; part++)
      builder.piece(way, i, way.color, [edges[part - 1] ?? 0, lift, edges[part] ?? 0, lift]);
}

/** Kerbs and sidewalks stop where another street begins. */
function drawEdges(builder: StripBuilder, way: Way, others: readonly Way[]): void {
  const isHidden = (x: number, z: number, offset: number) =>
    isCloserThan(x, z, way, offset * FOLD_SHARE) ||
    others.some((other) => isCloserThan(x, z, other, other.half - 0.05));
  const inner = way.half + KERB.width;
  const outer = way.half + SIDEWALK.width;
  for (const side of [-1, 1])
    for (let i = 0; i < way.points.length - 1; i++) {
      const add = (color: string, section: Section) => {
        builder.piece(way, i, color, section, isHidden);
      };
      add(KERB.face, [side * way.half, 0, side * way.half, LIFT.kerb]);
      add(KERB.color, [side * way.half, LIFT.kerb, side * inner, LIFT.kerb]);
      add(SIDEWALK.color, [side * inner, LIFT.sidewalk, side * outer, LIFT.sidewalk]);
      add(SIDEWALK.color, [side * outer, LIFT.sidewalk, side * outer, 0]);
    }
}

function drawCentreLine(builder: StripBuilder, way: Way): void {
  let along = 0;
  for (let i = 0; i < way.points.length - 1; i++) {
    const [from, to] = way.points.slice(i, i + 2);
    if (!from || !to) continue;
    if (along % (CENTRE.dash + CENTRE.gap) < CENTRE.dash)
      builder.piece(way, i, CENTRE.color, [-CENTRE.halfWidth, LIFT.line, CENTRE.halfWidth, LIFT.line]);
    along += Math.hypot(to.x - from.x, to.z - from.z);
  }
}

export function buildStreetStrips(streets: readonly StreetWay[], world: StripWorld): Strips {
  const builder = new StripBuilder(world);
  const ways = streets.map(prepare);
  const carRoads = ways.filter(({ kind }) => !NARROW_KINDS.has(kind));
  for (const way of ways) {
    drawCarriageway(builder, way);
    if (KINDS_WITH_SIDEWALK.has(way.kind))
      drawEdges(
        builder,
        way,
        carRoads.filter((other) => other !== way),
      );
    if (KINDS_WITH_CENTRE_LINE.has(way.kind) && !way.isOneWay) drawCentreLine(builder, way);
  }
  return builder.strips;
}
