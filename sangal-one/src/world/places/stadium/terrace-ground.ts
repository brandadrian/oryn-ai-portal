// Ground of the terrace and of the square before it: levelled before the tile is drawn, paved on its picture
import type { Grid, StadiumTile } from './ground';
import { ANNEX_FLOOR_Y, isBelowAnnex } from './annex-plan';
import { toPitch, toWorld, type Spot } from './plan';
import {
  DECK_DEPTH_M,
  distanceBehindEdge,
  edgeBehind,
  FORECOURT,
  levelledHeight,
  TERRACE_EDGE,
} from './terrace-plan';
import type { FlatLine, TileRoad } from '../../../domain/city/tile';

const REACH = { along: 160, across: 125 };
const PAVING = { color: '#8f8b82', joint: '#7f7b72', jointEveryM: 4, jointWidthM: 0.12 };
const TERRACE_COLOR = '#8b8880';

/** Runs before the ground of the tile is drawn, so that trees and people stand at the right height. */
export function levelTerraceGround(tile: StadiumTile, { step, pointsPerSide }: Grid): void {
  for (let j = 0; j < pointsPerSide; j++)
    for (let i = 0; i < pointsPerSide; i++) {
      const place = toPitch(tile.x0 + i * step, tile.z0 + j * step);
      if (Math.abs(place[0]) > REACH.along || Math.abs(place[1]) > REACH.across) continue;
      const index = j * pointsPerSide + i;
      const height = (tile.ground[index] ?? 0) / 100;
      const levelled = isBelowAnnex(place) ? Math.min(height, ANNEX_FLOOR_Y) : levelledHeight(place, height);
      tile.ground[index] = Math.round(levelled * 100);
    }
}

const WAYS_ON_FOOT = new Set(['footway', 'path', 'steps', 'pedestrian', 'cycleway']);
const CHECK_EVERY_M = 2;

/** Is this place on the deck or below it? Mapped ways do not say which of the two they mean. */
function isAtDeck(tile: StadiumTile, [x, z]: Spot): boolean {
  const distance = distanceBehindEdge(toPitch(tile.cx + x / 100, tile.cz + z / 100));
  return distance !== null && distance > -1 && distance < DECK_DEPTH_M + 1;
}

/** Places along a line that are at most 2 m apart, each with a mark if the line has a corner there. */
function* placesAlong(line: FlatLine): Generator<{ at: Spot; isCorner: boolean }> {
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [fromX = 0, fromZ = 0, toX = 0, toZ = 0] = line.slice(i, i + 4);
    const steps = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / (CHECK_EVERY_M * 100)) || 1;
    for (let step = i ? 1 : 0; step <= steps; step++)
      yield {
        at: [fromX + ((toX - fromX) * step) / steps, fromZ + ((toZ - fromZ) * step) / steps],
        isCorner: step === 0 || step === steps,
      };
  }
}

/** Leaves out what lies at the deck, in pieces of a line with x and z in centimetres. */
function cutAtDeck(tile: StadiumTile, line: FlatLine): number[][] {
  const parts: number[][] = [];
  let part: number[] = [];
  for (const { at, isCorner } of placesAlong(line)) {
    if (isAtDeck(tile, at)) part = [];
    else {
      if (!part.length) parts.push(part);
      if (isCorner || !part.length) part.push(...at);
    }
  }
  return parts.filter(({ length }) => length > 2);
}

/** Passers-by walk on the ground, so their ways must not lead through the deck of the terrace. */
export function removeWaysAtDeck(tile: StadiumTile): void {
  tile.roads = tile.roads.flatMap((road): TileRoad[] => {
    const [name, kind, isBridge, isOneWay, line] = road;
    if (isBridge || !WAYS_ON_FOOT.has(kind)) return [road];
    return cutAtDeck(tile, line).map((part) => [name, kind, isBridge, isOneWay, part]);
  });
}

function trace(tile: StadiumTile, context: CanvasRenderingContext2D, outline: readonly Spot[]): void {
  context.beginPath();
  for (const place of outline) {
    const [x, z] = toWorld(...place);
    context.lineTo(x - tile.cx, z - tile.cz);
  }
  context.closePath();
}

export function paintTerraceGround(tile: StadiumTile, context: CanvasRenderingContext2D): void {
  context.save();
  const behind = edgeBehind(5);
  trace(tile, context, [...FORECOURT, ...[...behind.slice(3)].reverse()]);
  context.fillStyle = PAVING.color;
  context.fill();
  context.clip();
  context.strokeStyle = PAVING.joint;
  context.lineWidth = PAVING.jointWidthM;
  for (let at = -100; at <= 110; at += PAVING.jointEveryM)
    for (const line of [
      [
        [at, 40],
        [at, 110],
      ],
      [
        [-100, at],
        [110, at],
      ],
    ] as const) {
      const [from, to] = [toWorld(line[0][0], line[0][1]), toWorld(line[1][0], line[1][1])];
      context.beginPath();
      context.moveTo(from[0] - tile.cx, from[1] - tile.cz);
      context.lineTo(to[0] - tile.cx, to[1] - tile.cz);
      context.stroke();
    }
  context.restore();
  trace(tile, context, [
    [-98, -58],
    [-83, -58],
    [-83, 0],
    [83, 0],
    [83, -50],
    [97, -32],
    ...[...TERRACE_EDGE].reverse(),
  ]);
  context.fillStyle = TERRACE_COLOR;
  context.fill();
}
