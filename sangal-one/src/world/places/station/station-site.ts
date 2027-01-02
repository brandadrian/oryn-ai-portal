import type { Material, Texture } from 'three';
import type { Position } from '../../../shared/geometry';
import type { Random } from '../../../shared/random';
import type { CityBatch, Turn } from '../../building-kit/city-batch';
import type { Corners } from '../../building-kit/face-batch';
import type { Size } from '../../building-kit/shape-builder';
import type { MeasuredTile } from '../measured-tile';
import type { TrackGrid } from './track-grid';

/** Outline of a body that people and vehicles cannot pass: x from, x to, z from, z to, corners */
export type Solid = [number, number, number, number, Float32Array];

/** What the station needs of a tile beyond the measured houses */
export interface StationTile extends MeasuredTile {
  x0: number;
  z0: number;
  /** Tracks of the tile: kind and line in centimetres from the middle */
  rails: [unknown, number[]][];
  solids: Solid[];
  /** Painted fields of the ground: kind and outlines in centimetres from the middle */
  areas: [string, number[][]][];
  coarse: Texture;
  groundMat: { map: Texture | null };
  leaves: Record<string, { removeFromParent: () => void; dispose: () => void }> | null;
  houses: (MeasuredTile['houses'][number] & { s?: string })[];
}

/** A thin bar between two points: from, to, thickness, colour */
export type Rod = [from: Position, to: Position, thickness: number, color: number];

const TILE_M = 200;

/**
 * Drawing of the station on one tile. What is handed to later() is drawn into the near details,
 * which are only shown close by; batch then points to their batch.
 */
export class StationSite {
  batch: CityBatch;
  readonly tile: StationTile;
  readonly grid: TrackGrid;
  /** Random numbers of this tile, for curtains */
  readonly random: Random;
  readonly groundAt: (x: number, z: number) => number;
  rods: Rod[] = [];
  readonly details: (() => void)[] = [];

  constructor(
    { tile, grid, batch }: { tile: StationTile; grid: TrackGrid; batch: CityBatch },
    random: Random,
    groundAt: (x: number, z: number) => number,
  ) {
    this.tile = tile;
    this.grid = grid;
    this.batch = batch;
    this.random = random;
    this.groundAt = groundAt;
  }

  /** The place lies on this tile, so this tile draws it */
  isMine(x: number, z: number): boolean {
    const { x0, z0 } = this.tile;
    return x >= x0 && x < x0 + TILE_M && z >= z0 && z < z0 + TILE_M;
  }

  /** Drawn later, into the near details */
  later(...draw: (() => void)[]): void {
    this.details.push(...draw);
  }

  part(kind: string, at: Position, size: Size, turn: Turn, color?: number): void {
    this.batch.part(kind, at, size, turn, color);
  }

  quad(material: Material, corners: Corners, across = 1, up = 1): void {
    this.batch.quad(material, corners, across, up);
  }

  triangle(material: Material, corners: [Position, Position, Position], uvs: number[]): void {
    this.batch.triangle(material, corners, uvs);
  }

  /** Box on the ground of this tile, y is its middle above the ground */
  boxOnGround([x, y, z]: Position, size: Size, turn: number, color: number, kind = 'stBox'): void {
    if (this.isMine(x, z)) this.part(kind, [x, this.groundAt(x, z) + y, z], size, turn, color);
  }

  /** Box square to the tracks, y is its middle above the ground */
  box([along, across, y]: Position, size: Size, color: number, kind?: string): void {
    const [x, z] = this.grid.spot(along, across);
    this.boxOnGround([x, y, z], size, this.grid.turn, color, kind);
  }

  /** Square post of height on the tracks; false if it is not on this tile or in an underpass */
  post([along, across]: [number, number], height: number, color: number, radius = 0.16, foot = 0): boolean {
    const [x, z] = this.grid.spot(along, across);
    if (!this.isMine(x, z) || this.grid.isInOpening(x, z, radius)) return false;
    const size: Size = [radius * 2, height - foot, radius * 2];
    this.part('stBox', [x, this.groundAt(x, z) + (height + foot) / 2, z], size, this.grid.turn, color);
    this.tile.trunks.push([x, z, radius + 0.1]);
    return true;
  }

  rod(from: Position, to: Position, thickness: number, color: number): void {
    if (this.isMine((from[0] + to[0]) / 2, (from[2] + to[2]) / 2))
      this.rods.push([from, to, thickness, color]);
  }

  /** Round obstacle on this tile */
  addObstacle(x: number, z: number, radius: number): void {
    this.tile.trunks.push([x, z, radius]);
  }

  /** Rectangular body that nobody can pass */
  addSolid(x: number, z: number, turn: number, [width, depth]: [number, number]): void {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const corners: number[] = [];
    for (const [sideX, sideZ] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const)
      corners.push(
        x + ((sideX * width) / 2) * cos + ((sideZ * depth) / 2) * sin,
        z - ((sideX * width) / 2) * sin + ((sideZ * depth) / 2) * cos,
      );
    const xs = [0, 2, 4, 6].map((index) => corners[index] ?? 0);
    const zs = [1, 3, 5, 7].map((index) => corners[index] ?? 0);
    this.tile.solids.push([
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...zs),
      Math.max(...zs),
      new Float32Array(corners),
    ]);
  }
}
