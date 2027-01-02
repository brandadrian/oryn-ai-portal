// Terrace on the south side with the shops below it, as on the photos: a light concrete band on round
// columns, glass behind them, a stair in the east and the concrete wall at the street
import type { Position } from '../../../shared/geometry';
import type { LevelMap } from '../../../domain/levels/level-map';
import { createStrip } from '../../../domain/levels/level-map';
import type { Bowl } from './bowl';
import { isAtFootbridge } from './footbridge-plan';
import { addOutline, type StadiumTile } from './ground';
import { fieldCorners } from './pylon-picture';
import { point, toWorld, type Plan, type Spot } from './plan';
import {
  CLOSED_EDGES,
  DECK_DEPTH_M,
  edgeBehind,
  edgePieces,
  SHOPS_BEHIND_EDGE_M,
  STREET_WALLS,
  STREET_Y,
  TERRACE_EDGE,
  TERRACE_Y,
  type EdgePiece,
} from './terrace-plan';

const BAND = { top: TERRACE_Y + 0.35, bottom: TERRACE_Y - 1.75 };
const FOOT_Y = -20.5;
const RAIL_HEIGHT_M = 1.1;
const LIGHT_CONCRETE = 0xd4d2cb;
const WALL_CONCRETE = 0xa39d90;
const RAIL_COLOR = 0xb9bfc1;
/** Sign of a shop: `share` of the width of its window */
const SIGN = { share: 0.44, height: 0.66, out: 0.12, y: BAND.bottom - 0.4 };
/** Small fields of the advertising column */
const FIRST_SHOP_FIELD = 2;
const SHOP_FIELDS = 22;
const COLUMN_RADIUS_M = 0.35;
const WALL = { height: 1.15, thickness: 0.35 };
/** Piece of the edge beside which the stair goes up, and its width */
const STAIR = { piece: 15, width: 2.6, steps: 34 };
/** The stands begin here, as a share of the way from the pitch to the outline */
const STAND_SHARE = 0.93;

const between = (from: Spot, to: Spot, share: number): Spot => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
];
const moved = ([along, across]: Spot, [dAlong, dAcross]: Spot, distance: number): Spot => [
  along + dAlong * distance,
  across + dAcross * distance,
];

interface Face {
  from: Spot;
  to: Spot;
  bottom: number;
  top: number;
}

const upright = ({ from, to, bottom, top }: Face): [Position, Position, Position, Position] => [
  point(...from, bottom),
  point(...to, bottom),
  point(...to, top),
  point(...from, top),
];

/** Level quad between two lines */
const level = (
  first: Spot[],
  second: Spot[],
  i: number,
  y: number,
): [Position, Position, Position, Position] => {
  const at = (line: Spot[], index: number): Position => point(...(line[index] ?? [0, 0]), y);
  return [at(first, i), at(first, i + 1), at(second, i + 1), at(second, i)];
};

const pictureOf = (width: number, height: number, sizeM = 4) =>
  [
    [0, 0],
    [width / sizeM, 0],
    [width / sizeM, height / sizeM],
    [0, height / sizeM],
  ] as const;

function drawDeck(bowl: Bowl, lines: { edge: Spot[]; glass: Spot[]; end: Spot[] }): void {
  const { concrete } = bowl.materials;
  edgePieces(lines.edge).forEach(({ from, to, length }, i) => {
    const { top, bottom } = BAND;
    bowl.quad(concrete, LIGHT_CONCRETE, {
      corners: upright({ from, to, bottom, top }),
      uvs: pictureOf(length, top - bottom, 6),
    });
    bowl.quad(concrete, 0x98958d, {
      corners: level(lines.edge, lines.end, i, TERRACE_Y),
      uvs: pictureOf(length, DECK_DEPTH_M, 6),
    });
    bowl.quad(concrete, 0x8f8d86, {
      corners: level(lines.edge, lines.glass, i, bottom),
      uvs: pictureOf(length, SHOPS_BEHIND_EDGE_M),
    });
  });
}

/** Railing in pieces of about 2.4 m. Where a footbridge begins it is open. */
function drawRailing(bowl: Bowl, { from, to, length, inward }: EdgePiece): void {
  const inset = 0.25;
  const [first, second] = [moved(from, inward, inset), moved(to, inward, inset)];
  const count = Math.round(length / 2.4);
  for (let i = 0; i < count; i++) {
    if (isAtFootbridge(...toWorld(...between(first, second, (i + 0.5) / count)))) continue;
    const [start, end] = [between(first, second, i / count), between(first, second, (i + 1) / count)];
    for (const height of [RAIL_HEIGHT_M, RAIL_HEIGHT_M * 0.68])
      bowl.bar(
        point(...start, TERRACE_Y + height),
        point(...end, TERRACE_Y + height),
        [0.06, 0.06],
        RAIL_COLOR,
      );
    bowl.part(point(...start, TERRACE_Y + RAIL_HEIGHT_M / 2), [0.06, RAIL_HEIGHT_M, 0.06], RAIL_COLOR);
  }
}

/** Name of a shop in the dark strip above its window, a field from the picture of the advertising column */
function drawShopSign(
  bowl: Bowl,
  { from, to, inward }: Pick<EdgePiece, 'from' | 'to' | 'inward'>,
  kind: number,
): void {
  const outward: Spot = [-inward[0], -inward[1]];
  const [left, right] = [0.5 - SIGN.share / 2, 0.5 + SIGN.share / 2].map((share) =>
    moved(between(from, to, share), outward, SIGN.out),
  ) as [Spot, Spot];
  bowl.bar(point(...left, SIGN.y), point(...right, SIGN.y), [0.16, SIGN.height + 0.06], 0x2b3033);
  const front = (spot: Spot): Spot => moved(spot, outward, 0.1);
  bowl.quad(bowl.materials.pylon, 0xffffff, {
    corners: upright({
      from: front(left),
      to: front(right),
      bottom: SIGN.y - SIGN.height / 2,
      top: SIGN.y + SIGN.height / 2,
    }),
    uvs: fieldCorners(FIRST_SHOP_FIELD + (kind % SHOP_FIELDS)),
  });
}

/** Windows in pieces of about 5 m, above each one the sign of the shop */
function drawShops(bowl: Bowl, { from, to, length, inward }: EdgePiece, seed: number): void {
  const windows = bowl.tools.kit.materials.shopWindows;
  const count = Math.max(1, Math.round(length / 5));
  for (let i = 0; i < count; i++) {
    const [first, second] = [between(from, to, i / count), between(from, to, (i + 1) / count)];
    const kind = seed * 3 + i;
    const material = windows[kind % windows.length];
    if (material)
      bowl.quad(material, 0xffffff, {
        corners: upright({ from: first, to: second, bottom: STREET_Y + 0.1, top: BAND.bottom - 0.75 }),
      });
    drawShopSign(bowl, { from: first, to: second, inward }, kind);
  }
  bowl.quad(bowl.materials.concrete, 0x33393c, {
    corners: upright({ from, to, bottom: BAND.bottom - 0.8, top: BAND.bottom }),
  });
  bowl.quad(bowl.materials.concrete, 0x6f7476, {
    corners: upright({ from, to, bottom: FOOT_Y, top: STREET_Y + 0.12 }),
  });
}

function columnPlaces({ from, to, length, inward }: EdgePiece): Spot[] {
  const count = Math.max(1, Math.round(length / 8));
  return Array.from({ length: count }, (_, i) => moved(between(from, to, (i + 0.5) / count), inward, 0.8));
}

function drawColumns(bowl: Bowl, piece: EdgePiece): void {
  for (const at of columnPlaces(piece)) {
    const foot = Math.min(STREET_Y, bowl.tools.groundAt(...toWorld(...at)));
    const height = BAND.bottom - foot;
    bowl.part(point(...at, foot + height / 2), [0.42, height, 0.42], 0xb9b7b0);
  }
}

/** Straight stair before the edge from the square up to the terrace */
function drawStair(bowl: Bowl, piece: EdgePiece): void {
  const outward: Spot = [-piece.inward[0], -piece.inward[1]];
  const rise = (TERRACE_Y - STREET_Y) / STAIR.steps;
  for (let i = 0; i < STAIR.steps; i++) {
    const [first, second] = [
      between(piece.from, piece.to, i / STAIR.steps),
      between(piece.from, piece.to, (i + 1) / STAIR.steps),
    ];
    const y = STREET_Y + rise * (i + 0.5);
    bowl.bar(
      point(...moved(first, outward, STAIR.width / 2), y),
      point(...moved(second, outward, STAIR.width / 2), y),
      [STAIR.width, rise + 0.25],
      i % 2 ? 0xbdbab2 : 0xcbc8c0,
    );
  }
  for (const side of [0.05, STAIR.width])
    bowl.bar(
      point(...moved(piece.from, outward, side), STREET_Y + 1),
      point(...moved(piece.to, outward, side), TERRACE_Y + 1),
      [0.07, 0.07],
      RAIL_COLOR,
    );
}

function drawStreetWalls(bowl: Bowl): void {
  for (const line of STREET_WALLS)
    for (const { from, to } of edgePieces(line)) {
      const y = STREET_Y + WALL.height / 2 - 0.2;
      bowl.bar(point(...from, y), point(...to, y), [WALL.thickness, WALL.height + 0.4], WALL_CONCRETE);
    }
}

function addBlock(tile: StadiumTile, [from, to]: [Spot, Spot], inward: Spot, depth: number): void {
  addOutline(tile, [
    ...toWorld(...from),
    ...toWorld(...to),
    ...toWorld(...moved(to, inward, depth)),
    ...toWorld(...moved(from, inward, depth)),
  ]);
}

/**
 * Obstacles of the terrace. They are added to every tile, because each tile only knows its own ones.
 * Nobody gets behind the glass: the room below the deck is closed as a whole.
 */
export function addTerraceSolids(tile: StadiumTile, plan: Plan): void {
  edgePieces(TERRACE_EDGE).forEach((piece, i) => {
    const { from, to, inward } = piece;
    const front: [Spot, Spot] = [
      moved(from, inward, SHOPS_BEHIND_EDGE_M),
      moved(to, inward, SHOPS_BEHIND_EDGE_M),
    ];
    addBlock(tile, front, inward, Math.max(1, depthAt(piece, plan) - SHOPS_BEHIND_EDGE_M));
    if (i < CLOSED_EDGES) return;
    for (const at of columnPlaces(piece)) tile.trunks.push([...toWorld(...at), COLUMN_RADIUS_M]);
  });
  edgePieces(edgeBehind(SHOPS_BEHIND_EDGE_M)).forEach(({ from, to, inward }) => {
    addBlock(tile, [from, to], inward, 1);
  });
  for (const line of STREET_WALLS)
    for (const { from, to, inward } of edgePieces(line)) addBlock(tile, [from, to], inward, WALL.thickness);
}

export function drawTerrace(bowl: Bowl): void {
  const edge = [...TERRACE_EDGE];
  const glass = edgeBehind(SHOPS_BEHIND_EDGE_M);
  drawDeck(bowl, { edge, glass, end: edgeBehind(DECK_DEPTH_M) });
  const pieces = edgePieces(edge);
  pieces.forEach((piece, i) => {
    if (i !== STAIR.piece) drawRailing(bowl, piece);
    else drawStair(bowl, piece);
    if (i >= CLOSED_EDGES) drawColumns(bowl, piece);
  });
  edgePieces(glass).forEach((piece, i) => {
    if (i >= CLOSED_EDGES) drawShops(bowl, piece, i);
    else
      bowl.quad(bowl.materials.concrete, 0xa5a59f, {
        corners: upright({
          from: edge[i] ?? piece.from,
          to: edge[i + 1] ?? piece.to,
          bottom: FOOT_Y,
          top: BAND.bottom,
        }),
        uvs: pictureOf(piece.length, 7),
      });
  });
  drawStreetWalls(bowl);
}

/** How deep the terrace is before the stands begin */
function depthAt(piece: EdgePiece, { outline, inner }: Plan): number {
  const middle = between(piece.from, piece.to, 0.5);
  const distances = outline.map(([along, across], i) => {
    const start = inner[i] ?? [0, 0];
    const foot = between(start, [along, across], STAND_SHARE);
    return Math.hypot(foot[0] - middle[0], foot[1] - middle[1]);
  });
  return Math.min(DECK_DEPTH_M, ...distances);
}

/** Makes the terrace and its stair passable. */
export function addTerraceLevels(levels: LevelMap, plan: Plan): void {
  const asPoint = (place: Spot) => {
    const [x, z] = toWorld(...place);
    return { x, z };
  };
  edgePieces(TERRACE_EDGE).forEach((piece, i) => {
    const depth = depthAt(piece, plan);
    const line = {
      from: moved(piece.from, piece.inward, depth / 2),
      to: moved(piece.to, piece.inward, depth / 2),
    };
    levels.addStrip(
      createStrip({
        from: asPoint(line.from),
        to: asPoint(line.to),
        startHeight: TERRACE_Y,
        endHeight: TERRACE_Y,
        halfWidth: depth / 2,
        before: 1.5,
        after: 1.5,
        thick: TERRACE_Y - BAND.bottom,
      }),
    );
    if (i !== STAIR.piece) return;
    const outward: Spot = [-piece.inward[0], -piece.inward[1]];
    levels.addStrip(
      createStrip({
        from: asPoint(moved(piece.from, outward, STAIR.width / 2)),
        to: asPoint(moved(piece.to, outward, STAIR.width / 2)),
        startHeight: STREET_Y,
        endHeight: TERRACE_Y,
        halfWidth: STAIR.width / 2 + 0.15,
      }),
    );
  });
}
