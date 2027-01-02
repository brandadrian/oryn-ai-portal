import type { CityBatch } from '../../../building-kit/city-batch';
import type { WallStrip } from '../../../../content/schemas/old-town-landmarks';
import type { EastTools } from '../east-tools';

/** Puts a box `out` metres in front of the wall: height of its middle, size and colour. */
export type WallPiece = (
  out: number,
  up: number,
  size: readonly [number, number, number],
  color: number,
) => void;

const MIN_WALL_M = 5;

/**
 * For every wall at a street within the area, with a smallest distance between them:
 * `draw` gets a function that puts one piece in front of the wall.
 */
export function drawAlongWalls(
  tools: Pick<EastTools, 'survey' | 'isInsideHouse'>,
  batch: CityBatch,
  isNear: (x: number, z: number) => boolean,
  apart: number,
  draw: (piece: WallPiece) => void,
): void {
  const used: (readonly [number, number])[] = [];
  for (const house of tools.survey.houses)
    for (const wall of house[6]) {
      const [x1, z1, x2, z2] = wall;
      const length = Math.hypot(x2 - x1, z2 - z1);
      const [middleX, middleZ] = [(x1 + x2) / 2, (z1 + z2) / 2];
      if (!wall[7] || length < MIN_WALL_M || !isNear(middleX, middleZ)) continue;
      let [nx, nz] = [(z2 - z1) / length, -(x2 - x1) / length];
      if (tools.isInsideHouse(middleX + nx, middleZ + nz)) [nx, nz] = [-nx, -nz];
      if (
        tools.isInsideHouse(middleX + nx * 1.5, middleZ + nz * 1.5) ||
        used.some(([usedX, usedZ]) => Math.hypot(usedX - middleX, usedZ - middleZ) < apart)
      )
        continue;
      used.push([middleX, middleZ]);
      const turn = Math.atan2(nx, nz);
      draw((out, up, size, color) => {
        batch.box([middleX + nx * out, up, middleZ + nz * out], size, color, turn);
      });
    }
}

const isInStrip =
  ({ fromX, toX, slope, offset, reach }: WallStrip['area']) =>
  (x: number, z: number): boolean =>
    x > fromX && x < toX && Math.abs(z + slope * x + offset) < reach;

/** Red flags with a white cross along the Multergasse */
export function drawWallFlags(tools: EastTools, batch: CityBatch, { area, apart }: WallStrip): void {
  drawAlongWalls(tools, batch, isInStrip(area), apart, (piece) => {
    piece(1.05, 6, [0.07, 0.07, 2.1], 0x43413d);
    piece(1.15, 5.1, [0.05, 1.7, 1.7], 0xb01620);
    piece(1.15, 5.1, [0.07, 1.06, 0.33], 0xfffdf0);
    piece(1.15, 5.1, [0.07, 0.33, 1.06], 0xfffdf0);
  });
}

/** Wall lanterns in the Spisergasse */
export function drawWallLanterns(tools: EastTools, batch: CityBatch, { area, apart }: WallStrip): void {
  drawAlongWalls(tools, batch, isInStrip(area), apart, (piece) => {
    piece(0.5, 4.5, [0.07, 0.07, 1], 0x232829);
    piece(0.95, 4.1, [0.36, 0.62, 0.36], 0x30302e);
    piece(0.95, 4.08, [0.38, 0.44, 0.38], 0xffe3a6);
  });
}
