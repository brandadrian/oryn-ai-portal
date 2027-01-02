import type { Material } from 'three';
import type { ArenaContent } from '../../../content/schemas/landmarks';
import type { Solid } from '../../../domain/city/tile';
import type { Stage } from '../../../domain/city/water';
import { LineFrame, type Position } from '../../../shared/geometry';
import type { Corners } from '../../building-kit/face-batch';
import { hexNumber } from '../place-kit/house-looks';
import type { DistrictTile } from '../place-kit/district-tile';
import { solidOf, type Obstacles } from './obstacles';
import type { Site } from './site';

type Spot = readonly [x: number, z: number];
type Line = readonly [Spot, Spot];

/** Neighbouring walkable areas overlap a little, so that no gap is left */
const OVERLAP_M = 0.05;
const MAST_M = 0.1;

const between = ([ax, az]: Spot, [bx, bz]: Spot, share: number): Spot => [
  ax + (bx - ax) * share,
  az + (bz - az) * share,
];
const distance = ([ax, az]: Spot, [bx, bz]: Spot): number => Math.hypot(bx - ax, bz - az);
const raised = ([x, z]: Spot, y: number): Position => [x, y, z];

/** Rows of steps around the sand. Each row reaches back to the rim, the next one lies on top of it. */
export class ArenaStand {
  readonly #arena: ArenaContent;

  constructor(arena: ArenaContent) {
    this.#arena = arena;
  }

  get rows(): number {
    return this.#arena.rows;
  }

  /** Number of straight pieces around the sand */
  get pieces(): number {
    return this.#arena.inner.length - 1;
  }

  heightOf(row: number): number {
    const { sandY, rimY, rows } = this.#arena;
    return sandY + ((row + 1) * (rimY - sandY)) / rows;
  }

  /** How far behind the sand a row begins, as a share of the way to the rim */
  shareOf(row: number): number {
    return (row / this.rows) * this.#arena.stepsShare;
  }

  /** Line from the sand to the rim at one corner. At both ends the rows step back. */
  across(corner: number, row: number): Line {
    const { endTreadM } = this.#arena;
    const last = this.pieces;
    const here = this.#corner(corner);
    if (corner > 0 && corner < last) return here;
    const next = this.#corner(corner ? last - 1 : 1);
    const pull = (row * endTreadM) / distance(here[0], next[0]);
    return [between(here[0], next[0], pull), between(here[1], next[1], pull)];
  }

  #corner(index: number): Line {
    const { inner, outer } = this.#arena;
    return [inner[index] ?? [0, 0], outer[index] ?? [0, 0]];
  }
}

const isEnd = (stand: ArenaStand, piece: number): boolean => piece === 0 || piece === stand.pieces - 1;

/** Front and back of a piece of a row: a narrow band, at the ends up to the rim */
function bandOf(stand: ArenaStand, row: number, piece: number): [front: Line, back: Line] {
  const [left, right] = [stand.across(piece, row), stand.across(piece + 1, row)];
  const near = stand.shareOf(row);
  const far = isEnd(stand, piece) || row === stand.rows - 1 ? 1 : stand.shareOf(row + 1);
  return [
    [between(...left, near), between(...right, near)],
    [between(...left, far), between(...right, far)],
  ];
}

function stageOf([front, back]: [Line, Line], height: number): Stage {
  const from = between(front[0], back[0], 0.5);
  const to = between(front[1], back[1], 0.5);
  const [x, z] = between(from, to, 0.5);
  const frame = LineFrame.between({ x, z }, { x: to[0], z: to[1] });
  const depth = Math.abs(frame.acrossOf(...between(...front, 0.5)));
  return {
    frame,
    halfLength: Math.max(distance(...front), distance(...back)) / 2 + OVERLAP_M,
    halfWidth: depth + OVERLAP_M,
    height,
  };
}

/** Where people can stand, the highest row first, because the first area at a place counts */
function arenaStages(stand: ArenaStand): Stage[] {
  const stages: Stage[] = [];
  for (let row = stand.rows - 1; row >= 0; row--)
    for (let piece = 0; piece < stand.pieces; piece++)
      stages.push(stageOf(bandOf(stand, row, piece), stand.heightOf(row)));
  return stages;
}

/** The measured house is a closed block, the arena is open */
export function openArena(tile: Pick<DistrictTile, 'houses' | 'solids'>, house: string): void {
  let first = 0;
  for (const { id, f } of tile.houses) {
    if (id === house) {
      tile.solids.splice(first, f.length);
      return;
    }
    first += f.length;
  }
}

function drawRows({ faces, materials: { concrete } }: Site, stand: ArenaStand, arena: ArenaContent): void {
  const [tread, riser] = [hexNumber(arena.colors.tread), hexNumber(arena.colors.riser)];
  const wall = (material: Material, [from, to]: Line, low: number, high: number): void => {
    const corners: Corners = [raised(from, low), raised(to, low), raised(to, high), raised(from, high)];
    faces.quad(material, riser, corners);
  };
  for (let row = 0; row < stand.rows; row++) {
    const top = stand.heightOf(row);
    const low = row ? stand.heightOf(row - 1) : arena.footY;
    const share = stand.shareOf(row);
    for (let piece = 0; piece < stand.pieces; piece++) {
      const [left, right] = [stand.across(piece, row), stand.across(piece + 1, row)];
      const front: Line = [between(...left, share), between(...right, share)];
      faces.quad(concrete, tread, [
        raised(front[1], top),
        raised(front[0], top),
        raised(left[1], top),
        raised(right[1], top),
      ]);
      wall(concrete, front, low, top);
    }
    for (const corner of [0, stand.pieces]) {
      const line = stand.across(corner, row);
      wall(concrete, [between(...line, share), line[1]], low, top);
    }
  }
}

function rimSolid(from: Spot, to: Spot, thickness: number): Solid {
  const length = distance(from, to) || 1;
  const outX = ((to[1] - from[1]) / length) * thickness;
  const outZ = ((from[0] - to[0]) / length) * thickness;
  return solidOf([from, to, [to[0] + outX, to[1] + outZ], [from[0] + outX, from[1] + outZ]]);
}

/** Pieces of the rim from corner to corner */
const rimPieces = ({ outer }: ArenaContent): Line[] =>
  outer.slice(1).map((to, i): Line => [outer[i] ?? to, to]);

/** The rows to stand on and the wall behind them */
export const arenaObstacles = (arena: ArenaContent): Obstacles => ({
  stages: arenaStages(new ArenaStand(arena)),
  solids: rimPieces(arena).map(([from, to]) => rimSolid(from, to, arena.rim.thickM)),
});

/** Wall behind the last row with masts on it */
function drawRim({ batch }: Site, arena: ArenaContent): void {
  const { rimY, footY, rim } = arena;
  const [wall, mast] = [hexNumber(arena.colors.wall), hexNumber(arena.colors.mast)];
  const top = rimY + rim.wallM;
  for (const [from, to] of rimPieces(arena)) {
    const turn = Math.atan2(from[1] - to[1], to[0] - from[0]);
    const [x, z] = between(from, to, 0.5);
    const size = [distance(from, to) + rim.thickM, top - footY, rim.thickM] as const;
    batch.part('part', [x, (top + footY) / 2, z], size, turn, wall);
    for (const share of [0, 0.5]) {
      const [mastX, mastZ] = between(from, to, share);
      batch.part('part', [mastX, top + rim.mastM / 2, mastZ], [MAST_M, rim.mastM, MAST_M], turn, mast);
    }
  }
}

/** Open arena: sand, rows of concrete steps and a wall with masts around them */
export function drawArena(site: Site, arena: ArenaContent): void {
  const stand = new ArenaStand(arena);
  openArena(site.tile, arena.house);
  drawRows(site, stand, arena);
  drawRim(site, arena);
}
