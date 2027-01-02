// Streets with sharp edges near the player: carriageway, kerbs, sidewalks, paths and the line in the middle
import type { Point } from '../../shared/geometry';
import {
  KINDS_WITH_CENTRE_LINE,
  KINDS_WITH_SIDEWALK,
  ROAD_LOOKS,
  roadKindOf,
  UNKNOWN_ROAD,
} from './road-kinds';
import { roundCorners, sidesOf, splitLine } from './smooth-line';

export interface StreetWay {
  kind: string;
  isOneWay: boolean;
  /** Half width in metres instead of the usual one of its kind */
  half?: number;
  /** Its markings are drawn by somebody else */
  hasNoCentreLine?: boolean;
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
  hasNoCentreLine: boolean;
  points: Point[];
  /** To the right of every point, one metre long or a little more in bends */
  sides: Point[];
}

function prepare({ kind: raw, isOneWay, line, half, hasNoCentreLine = false }: StreetWay): Way {
  const kind = roadKindOf(raw);
  const [width, own] = ROAD_LOOKS[kind] ?? UNKNOWN_ROAD;
  const color = NARROW_KINDS.has(kind) ? own : ASPHALT;
  const points = splitLine(roundCorners(line), STEP_M);
  const sides = sidesOf(points);
  return { kind, half: half ?? width / 2, color, isOneWay, hasNoCentreLine, points, sides };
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

const boxOf = ({ points, half }: Way): readonly [number, number, number, number] => {
  const [xs, zs] = [points.map(({ x }) => x), points.map(({ z }) => z)];
  const room = half + SIDEWALK.width;
  return [Math.min(...xs) - room, Math.max(...xs) + room, Math.min(...zs) - room, Math.max(...zs) + room];
};

/** May two ways meet? Spares the search along ways that are far apart. */
function isNear(way: Way, other: Way): boolean {
  const [west, east, north, south] = boxOf(way);
  const [otherWest, otherEast, otherNorth, otherSouth] = boxOf(other);
  return west < otherEast && east > otherWest && north < otherSouth && south > otherNorth;
}

/** On the inside of a sharp bend a strip would fold over itself and end up closer to its street than meant */
const FOLD_SHARE = 0.97;

/** Offset to the right of the middle and height above the ground, of both edges of a strip */
type Section = readonly [fromOffset: number, fromLift: number, toOffset: number, toLift: number];

type Corner = readonly [x: number, z: number, lift: number, offset: number];
type IsHidden = (x: number, z: number, offset: number) => boolean;
/** Halvings in the search for the place of a cut, the last one is a few millimetres wide */
const CUT_STEPS = 8;

/** Takes away the hidden part of an outline, so that a kerb ends exactly at the street that crosses it. */
function cutOff(corners: readonly Corner[], isHidden: IsHidden): Corner[] {
  const hidden = corners.map(([x, z, , offset]) => isHidden(x, z, offset));
  if (!hidden.includes(true)) return [...corners];
  if (!hidden.includes(false)) return [];
  return corners.flatMap((corner, i) => {
    const next = (i + 1) % corners.length;
    const kept = hidden[i] ? [] : [corner];
    if (hidden[i] === hidden[next]) return kept;
    let [shown, gone] = [corner, corners[next] ?? corner];
    if (hidden[i]) [shown, gone] = [gone, shown];
    for (let step = 0; step < CUT_STEPS; step++) {
      const middle = shown.map((value, axis) => (value + (gone[axis] ?? value)) / 2) as unknown as Corner;
      if (isHidden(middle[0], middle[1], middle[3])) gone = middle;
      else shown = middle;
    }
    return [...kept, shown];
  });
}

class StripBuilder {
  readonly strips: Strips = new Map();

  constructor(readonly world: StripWorld) {}

  /** Any outline without dents, as triangles from its first corner */
  add(color: string, corners: readonly Corner[]): void {
    let list = this.strips.get(color);
    if (!list) this.strips.set(color, (list = []));
    for (let i = 2; i < corners.length; i++)
      for (const corner of [corners[0], corners[i - 1], corners[i]]) {
        if (!corner) continue;
        const [x, z, lift] = corner;
        list.push(x, this.world.heightAt(x, z) + lift, z);
      }
  }

  /** The piece of a strip between the points `i` and `i + 1`, cut off where `isHidden` begins. */
  piece(way: Way, i: number, color: string, section: Section, isHidden?: IsHidden) {
    const [from, to] = [way.points[i], way.points[i + 1]];
    const [fromSide, toSide] = [way.sides[i], way.sides[i + 1]];
    if (!from || !to || !fromSide || !toSide) return;
    const [left, leftLift, right, rightLift] = section;
    const middle = (left + right) / 2;
    const [x, z] = [
      (from.x + to.x + (fromSide.x + toSide.x) * middle) / 2,
      (from.z + to.z + (fromSide.z + toSide.z) * middle) / 2,
    ];
    if (this.world.isLeftOut(x, z)) return;
    const corner = (point: Point, side: Point, offset: number, lift: number): Corner => [
      point.x + side.x * offset,
      point.z + side.z * offset,
      lift,
      Math.abs(offset),
    ];
    const corners = [
      corner(from, fromSide, left, leftLift),
      corner(to, toSide, left, leftLift),
      corner(to, toSide, right, rightLift),
      corner(from, fromSide, right, rightLift),
    ];
    this.add(color, isHidden ? cutOff(corners, isHidden) : corners);
  }
}

function drawCarriageway(builder: StripBuilder, way: Way): void {
  // Where two streets cross, the wider one lies a hair higher, otherwise both would flicker
  const lift = (NARROW_KINDS.has(way.kind) ? LIFT.path : LIFT.road) + way.half * WIDTH_LIFT;
  drawLanes(builder, way, lift, WIDEST_STRIP_M);
}

function drawLanes(builder: StripBuilder, way: Way, lift: number, widest: number): void {
  const parts = Math.ceil((way.half * 2) / widest);
  const edges = Array.from({ length: parts + 1 }, (_, i) => -way.half + (way.half * 2 * i) / parts);
  for (let i = 0; i < way.points.length - 1; i++)
    for (let part = 1; part < edges.length; part++)
      builder.piece(way, i, way.color, [edges[part - 1] ?? 0, lift, edges[part] ?? 0, lift]);
}

/** Kerbs and sidewalks stop where another street begins. */
function hiddenAlong(way: Way, others: readonly Way[]): IsHidden {
  const crossing = others.filter((other) => other !== way && isNear(way, other));
  return (x, z, offset) =>
    isCloserThan(x, z, way, offset * FOLD_SHARE) ||
    crossing.some((other) => isCloserThan(x, z, other, other.half - 0.05));
}

function drawEdges(builder: StripBuilder, way: Way, others: readonly Way[]): void {
  const isHidden = hiddenAlong(way, others);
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
    if (KINDS_WITH_SIDEWALK.has(way.kind)) drawEdges(builder, way, carRoads);
    if (KINDS_WITH_CENTRE_LINE.has(way.kind) && !way.isOneWay && !way.hasNoCentreLine)
      drawCentreLine(builder, way);
  }
  return builder.strips;
}

export interface PavedStreet {
  line: readonly Point[];
  half: number;
}

/** The old town has streets without sidewalks: asphalt with a flush row of stones along its edges */
const FLUSH = { width: 0.22, lift: 0.03, step: 2.5, widest: 2 };

/** Corners of the triangles of all streets of the old town, heights are above the ground */
export function buildFlushStreets(streets: readonly PavedStreet[]): { asphalt: number[]; kerb: number[] } {
  const builder = new StripBuilder({ heightAt: () => 0, isLeftOut: () => false });
  const ways = streets
    .filter(({ line }) => line.length > 1)
    .map(({ line, half }): Way => {
      const points = splitLine(roundCorners(line), FLUSH.step);
      return {
        kind: '',
        half,
        color: 'asphalt',
        isOneWay: true,
        hasNoCentreLine: true,
        points,
        sides: sidesOf(points),
      };
    });
  for (const way of ways) {
    drawLanes(builder, way, way.half * WIDTH_LIFT, FLUSH.widest);
    const isHidden = hiddenAlong(way, ways);
    for (const side of [-1, 1])
      for (let i = 0; i < way.points.length - 1; i++)
        builder.piece(
          way,
          i,
          'kerb',
          [side * way.half, FLUSH.lift, side * (way.half + FLUSH.width), FLUSH.lift],
          isHidden,
        );
  }
  return { asphalt: builder.strips.get('asphalt') ?? [], kerb: builder.strips.get('kerb') ?? [] };
}
