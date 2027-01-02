import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import { isOnLine } from '../../building-kit/masonry/surveyed-line';
import type { MeasuredTile } from '../measured-tile';

/** A wall in metres: x, z, u, v, foot, eave, ridge, flags */
export type LoungeWall = readonly number[];

/** Frame of a wall measured from its left end: along to the right, up from the foot, out of the wall */
export class EdgeFrame {
  readonly length: number;
  readonly height: number;
  readonly turn: number;
  readonly #batch: CityBatch;
  readonly #start: [number, number];
  readonly #base: number;

  constructor(batch: CityBatch, wall: LoungeWall) {
    const [x = 0, z = 0, toX = 0, toZ = 0, base = 0, eave = 0] = wall;
    this.#batch = batch;
    this.#start = [x, z];
    this.#base = base;
    this.length = Math.hypot(toX - x, toZ - z);
    this.height = eave - base;
    this.turn = Math.atan2(z - toZ, toX - x);
  }

  at(along: number, up: number, out = 0): Position {
    const [x, z] = this.#start;
    const turn = this.turn;
    return [
      x + along * Math.cos(turn) + out * Math.sin(turn),
      this.#base + up,
      z - along * Math.sin(turn) + out * Math.cos(turn),
    ];
  }

  part(kind: string, [along, up, out]: Position, size: Position, color: number): void {
    this.#batch.part(kind, this.at(along, up, out), size, this.turn, color);
  }

  /** A picture as a board on the wall, `along` and `up` is its middle */
  board(material: Material, [along, up, out]: Position, [width, height]: [number, number]): void {
    this.#batch.quad(
      material,
      [
        this.at(along - width / 2, up - height / 2, out),
        this.at(along + width / 2, up - height / 2, out),
        this.at(along + width / 2, up + height / 2, out),
        this.at(along - width / 2, up + height / 2, out),
      ],
      1,
      1,
    );
  }
}

/** Centimetres of the tile file as metres of the city */
function wallOf({ cx, cz }: MeasuredTile, line: readonly number[]): LoungeWall {
  const metres = (index: number): number => (line[index] ?? 0) / 100;
  const [x, z, toX, toZ] = [cx + metres(0), cz + metres(1), cx + metres(2), cz + metres(3)];
  return [x, z, toX, toZ, metres(4), metres(5), metres(6), line[7] ?? 0];
}

type WallChoice = (wall: LoungeWall) => boolean;

/** Draws the measured shape of a house with own materials and returns its walls. Walls that are drawn by hand are left out. */
export function drawShell(
  batch: CityBatch,
  tile: MeasuredTile,
  id: string,
  [wall, roof]: [Material, Material],
  isByHand: WallChoice = () => false,
): LoungeWall[] {
  let roofAt = 0;
  let wallAt = tile.houses.reduce((sum, house) => sum + house.r, 0);
  const walls: LoungeWall[] = [];
  for (const house of tile.houses) {
    if (String(house.id) === id) {
      walls.push(...house.p.map((line) => wallOf(tile, line)));
      const gone = walls.filter(isByHand);
      drawHouseTriangles(batch, tile, [roofAt, house.r, roof], true);
      drawHouseTriangles(batch, tile, [wallAt, house.w, wall], false, gone);
    }
    roofAt += house.r;
    wallAt += house.w;
  }
  return walls;
}

const ON_WALL = { away: 0.25, past: 0.5 };
const ABOVE_M = 0.6;

/** True if a corner belongs to this wall and not to a higher storey behind it */
function isOnWall(point: Position, [x = 0, z = 0, toX = 0, toZ = 0, , eave = 0]: LoungeWall): boolean {
  if (point[1] > eave + ABOVE_M) return false;
  return isOnLine(
    point,
    [
      { x, z },
      { x: toX, z: toZ },
    ],
    ON_WALL,
  );
}

/** Triangles of a measured house: roofs with a level picture, walls with an upright one */
function drawHouseTriangles(
  batch: CityBatch,
  tile: MeasuredTile,
  [from, count, material]: [number, number, Material],
  isRoof: boolean,
  gone: readonly LoungeWall[] = [],
): void {
  const shapes = tile.shapes;
  for (let i = from * 9; i < (from + count) * 9; i += 9) {
    const corner = (offset: number): Position => [
      tile.cx + (shapes[i + offset] ?? 0) / 50,
      (shapes[i + offset + 1] ?? 0) / 50,
      tile.cz + (shapes[i + offset + 2] ?? 0) / 50,
    ];
    const points = [corner(0), corner(3), corner(6)] as const;
    if (gone.some((wall) => points.every((point) => isOnWall(point, wall)))) continue;
    const [first, second, third] = points;
    const normalX =
      (second[1] - first[1]) * (third[2] - first[2]) - (second[2] - first[2]) * (third[1] - first[1]);
    const normalZ =
      (second[0] - first[0]) * (third[1] - first[1]) - (second[1] - first[1]) * (third[0] - first[0]);
    const length = Math.hypot(normalX, normalZ) || 1;
    batch.triangle(
      material,
      points,
      points.flatMap(([x, y, z]) =>
        isRoof ? [x / 3, z / 3] : [(x * normalZ - z * normalX) / length / 2, y / 2],
      ),
    );
  }
}
