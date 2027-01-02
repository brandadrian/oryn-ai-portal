// Fountains, planters, tables and benches of the old town. All stand on the ground, heights are above it
import { CylinderGeometry, type BufferGeometry } from 'three';
import { pickFrom } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { createPartDrawer } from './turned-box';

export type FurnitureTools = Pick<PlaceTools, 'shapes' | 'random' | 'addObstacle'>;
type Place = readonly [x: number, z: number];

export const METAL = 0x2a3232;
const DARK_METAL = 0x2b3436;
const WOOD = 0xb58862;
/** Everything in the old town that is not built along a street stands in this direction */
const TURN = 0.32;

export const createBasin = (): BufferGeometry => new CylinderGeometry(0.5, 0.5, 1, 8);
export const createUmbrella = (): BufferGeometry => new CylinderGeometry(0.07, 0.5, 1, 10);

/** Width, middle, height and colour of the rings from the basin up to the top */
const FOUNTAIN_RINGS = [
  [6, 0.18, 0.36, 0x978c78],
  [5.85, 0.49, 0.54, 0xaea394],
  [6, 0.8, 0.17, 0xbdb3a4],
  [5.57, 0.9, 0.03, 0x536e67],
  [1.4, 1.25, 0.68, 0xb0a799],
  [1.55, 1.63, 0.18, 0x918574],
  [0.67, 2.67, 2, 0xbfb49e],
  [0.94, 3.67, 0.18, 0x948876],
  [0.71, 3.91, 0.32, 0xbda993],
  [0.45, 4.33, 0.6, 0x968466],
] as const;
const WATER_COLOR = 0xa1cad0;

export function drawFountain(batch: CityBatch, basin: BufferGeometry, [x, z]: Place, scale: number): void {
  for (const [width, middle, height, color] of FOUNTAIN_RINGS)
    batch.box([x, middle * scale, z], [width * scale, height * scale, width * scale], color, TURN, basin);
  for (let side = 0; side < 4; side++) {
    const angle = (Math.PI * side) / 2;
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
    batch.box(
      [x + cosine * 0.63 * scale, 1.91 * scale, z - sine * 0.63 * scale],
      [scale, 0.08 * scale, 0.08 * scale],
      METAL,
      angle,
    );
    batch.box(
      [x + cosine * 1.08 * scale, 1.36 * scale, z - sine * 1.08 * scale],
      [0.03, 1.09 * scale, 0.03],
      WATER_COLOR,
    );
  }
}

const LEAF_COLORS = [0x497331, 0x35531d, 0x64892c] as const;
const FLOWER_COLORS = [0xcb3751, 0xf1e2bc, 0xe3527b] as const;

/** Round tub with leaves and flowers. */
export function drawPlanter(batch: CityBatch, tools: FurnitureTools, [x, z]: Place, height = 0.98): void {
  const { shapes, random } = tools;
  batch.box([x, height * 0.34, z], [0.73, height * 0.68, 0.73], 0x7c6350, 0.4, shapes.cylinder);
  batch.box([x, height * 0.66, z], [0.77, 0.08, 0.77], 0x58483e, 0.4, shapes.cylinder);
  for (let leaf = 0; leaf < 10; leaf++) {
    const at = [
      x + random() * 0.5 - 0.25,
      height * 0.79 + random() * 0.3,
      z + random() * 0.5 - 0.25,
    ] as const;
    batch.box([...at], [0.41, 0.5, 0.41], pickFrom(LEAF_COLORS, random), 0, shapes.leaf);
  }
  for (let flower = 0; flower < 14; flower++) {
    const at = [
      x + random() * 0.76 - 0.38,
      height * 0.88 + random() * 0.32,
      z + random() * 0.76 - 0.38,
    ] as const;
    batch.box([...at], [0.12, 0.11, 0.12], pickFrom(FLOWER_COLORS, random), 0, shapes.leaf);
  }
  tools.addObstacle({ x, z }, 0.32);
}

export interface CafeTable {
  at: Place;
  /** Colour of the umbrella */
  umbrella?: number | undefined;
  isDark?: boolean | undefined;
}

/** Small round table with three chairs. */
export function drawCafeTable(
  batch: CityBatch,
  { shapes, addObstacle }: FurnitureTools,
  umbrellaShape: BufferGeometry,
  { at: [x, z], umbrella, isDark = false }: CafeTable,
): void {
  const disc = (up: number, [width, height]: readonly [number, number], color: number, turn = 0) => {
    batch.box([x, up, z], [width, height, width], color, turn, shapes.cylinder);
  };
  addObstacle({ x, z }, 0.53);
  disc(0.4, [0.065, 0.8], DARK_METAL);
  disc(0.05, [0.47, 0.05], DARK_METAL);
  disc(0.78, [0.91, 0.075], isDark ? DARK_METAL : 0xe9e1cb);
  if (umbrella !== undefined) {
    disc(1.45, [0.052, 2.86], 0xbfa075);
    batch.box([x, 2.52, z], [3.42, 0.64, 3.42], umbrella, 0.28, umbrellaShape);
    disc(2.19, [3.42, 0.14], umbrella, 0.28);
    disc(2.89, [0.1, 0.11], DARK_METAL);
  }
  for (let chair = 0; chair < 3; chair++) {
    const turn = (chair * 2 * Math.PI) / 3 + TURN;
    drawChair(batch, [x, z, turn], isDark ? DARK_METAL : WOOD);
    const cup = [x + 0.32 * Math.sin(turn), 0.86, z + 0.32 * Math.cos(turn)] as const;
    batch.box([...cup], [0.089, 0.102, 0.089], 0xf7ece2, 0, shapes.cylinder);
  }
}

function drawChair(batch: CityBatch, place: readonly [number, number, number], color: number): void {
  const part = createPartDrawer(batch, place);
  part([0, 0.46, 0.8], [0.45, 0.06, 0.43], color);
  for (const side of [-1, 1]) {
    part([0.19 * side, 0.46, 0.98], [0.026, 0.92, 0.026], DARK_METAL);
    part([0.19 * side, 0.225, 0.63], [0.026, 0.45, 0.026], DARK_METAL);
  }
  for (let slat = 0; slat < 3; slat++) part([0, 0.67 + slat * 0.093, 0.98], [0.43, 0.071, 0.035], color);
}

export function drawBench(batch: CityBatch, [x, z]: Place): void {
  for (let slat = 0; slat < 5; slat++) {
    batch.box([x + 0.04 * slat, 0.49, z + 0.12 * slat], [2, 0.045, 0.098], 0x73543b, TURN);
    batch.box([x + 0.18, 0.63 + slat * 0.093, z + 0.54], [2, 0.075, 0.055], 0x79573c, TURN);
  }
  for (const leg of [-0.74, 0.74])
    batch.box([x + leg, 0.24, z + 0.22 - 0.33 * leg], [0.09, 0.48, 0.44], METAL, TURN);
}
