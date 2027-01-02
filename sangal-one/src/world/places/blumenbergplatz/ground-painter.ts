import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import { WORD_AREAS, type GroundMaterials } from './ground-materials';
import type { Outline, Pair } from './levels';

/** Heights above the ground, from the asphalt up to the paint */
export const LEVELS = { asphalt: 0.012, patch: 0.016, sidewalk: 0.022, kerb: 0.028, paint: 0.034 } as const;

const NOWHERE: Pair = [0, 0];
const SHORTEST_M = 0.04;
const PICTURE_M = 5;
const KERB = { inset: 0.12, width: 0.26 };
const CROSSING_BAR_M = 0.52;
const TOOTH = { half: 0.25, length: 0.62 };

export interface LineStyle {
  width: number;
  material: Material;
  /** Stroke and gap, without them the line is solid */
  dash?: Pair;
  height?: number;
}

/** Sign of the arrow of a lane: g straight, l left, r right */
export type ArrowKind = 'g' | 'gr' | 'l';

/** Paints lines, pavements and signs on the ground. */
export class GroundPainter {
  readonly materials: GroundMaterials;
  readonly #batch: CityBatch;

  constructor(batch: CityBatch, materials: GroundMaterials) {
    this.#batch = batch;
    this.materials = materials;
  }

  area(material: Material, outline: Outline, height: number): void {
    this.#batch.area(material, outline, height);
  }

  /** Line along the points, solid or dashed */
  line(points: Outline, { width, material, dash = [0, 0], height = LEVELS.paint }: LineStyle): void {
    const [stroke, gap] = dash;
    const period = stroke + gap;
    let done = 0;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1] ?? NOWHERE;
      const [toX, toZ] = points[i] ?? NOWHERE;
      const length = Math.hypot(toX - x, toZ - z);
      const [alongX, alongZ] = [(toX - x) / length, (toZ - z) / length];
      const [acrossX, acrossZ] = [(-alongZ * width) / 2, (alongX * width) / 2];
      const piece = (from: number, to: number): void => {
        [from, to] = [Math.max(0, from), Math.min(length, to)];
        if (to - from < SHORTEST_M) return;
        const [startX, startZ, endX, endZ] = [
          x + alongX * from,
          z + alongZ * from,
          x + alongX * to,
          z + alongZ * to,
        ];
        this.#batch.quad(material, [
          [startX - acrossX, height, startZ - acrossZ],
          [endX - acrossX, height, endZ - acrossZ],
          [endX + acrossX, height, endZ + acrossZ],
          [startX + acrossX, height, startZ + acrossZ],
        ]);
      };
      if (!stroke) piece(0, length);
      else
        for (let start = Math.floor(done / period) * period; start < done + length; start += period)
          piece(start - done, start - done + stroke);
      done += length;
    }
  }

  /** Pavement to the left of the kerb line, with a light kerb stone */
  kerb(line: Outline, width: number, material: Material = this.materials.sidewalk): void {
    const normals = line.map((_, i): Pair => {
      const [beforeX, beforeZ] = line[Math.max(0, i - 1)] ?? NOWHERE;
      const [afterX, afterZ] = line[Math.min(line.length - 1, i + 1)] ?? NOWHERE;
      const length = Math.hypot(afterX - beforeX, afterZ - beforeZ);
      return [(afterZ - beforeZ) / length, -(afterX - beforeX) / length];
    });
    const y = LEVELS.sidewalk;
    const uv = ([x, z]: Pair): Pair => [x / PICTURE_M, z / PICTURE_M];
    for (let i = 1; i < line.length; i++) {
      const [start, end] = [line[i - 1] ?? NOWHERE, line[i] ?? NOWHERE];
      const [[startX, startZ], [endX, endZ]] = [normals[i - 1] ?? NOWHERE, normals[i] ?? NOWHERE];
      const outerEnd: Pair = [end[0] + endX * width, end[1] + endZ * width];
      const outerStart: Pair = [start[0] + startX * width, start[1] + startZ * width];
      const corner = ([x, z]: Pair): Position => [x, y, z];
      this.#batch.triangle(
        material,
        [corner(start), corner(end), corner(outerEnd)],
        [...uv(start), ...uv(end), ...uv(outerEnd)],
      );
      this.#batch.triangle(
        material,
        [corner(start), corner(outerEnd), corner(outerStart)],
        [...uv(start), ...uv(outerEnd), ...uv(outerStart)],
      );
    }
    this.line(
      line.map(([x, z], i): Pair => [
        x + (normals[i]?.[0] ?? 0) * KERB.inset,
        z + (normals[i]?.[1] ?? 0) * KERB.inset,
      ]),
      { width: KERB.width, material: this.materials.kerb, height: LEVELS.kerb },
    );
  }

  /** Zebra crossing: `count` bars from the middle `from` to the middle `to`, lying in `direction` */
  crossing(
    [from, to]: readonly [Pair, Pair],
    count: number,
    [directionX, directionZ]: Pair,
    length: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const share = i / (count - 1);
      const [x, z] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      this.line(
        [
          [x - (directionX * length) / 2, z - (directionZ * length) / 2],
          [x + (directionX * length) / 2, z + (directionZ * length) / 2],
        ],
        { width: CROSSING_BAR_M, material: this.materials.yellow },
      );
    }
  }

  /** Give-way line of triangles, pointing to the left of the way from `from` to `to` (side -1: right) */
  teeth([from, to]: readonly [Pair, Pair], count: number, material: Material, side = 1): void {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [alongX, alongZ] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const y = LEVELS.paint;
    for (let i = 0; i < count; i++) {
      const along = ((i + 0.5) * length) / count;
      const [x, z] = [from[0] + alongX * along, from[1] + alongZ * along];
      this.#batch.triangle(material, [
        [x - alongX * TOOTH.half, y, z - alongZ * TOOTH.half],
        [x + alongX * TOOTH.half, y, z + alongZ * TOOTH.half],
        [x + alongZ * TOOTH.length * side, y, z - alongX * TOOTH.length * side],
      ]);
    }
  }

  /** Arrow of a lane from its tail to its tip */
  arrow(tail: Pair, tip: Pair, kind: ArrowKind = 'g', material: Material = this.materials.white): void {
    const length = Math.hypot(tip[0] - tail[0], tip[1] - tail[1]);
    const [forwardX, forwardZ] = [(tip[0] - tail[0]) / length, (tip[1] - tail[1]) / length];
    const point = ([right, forward]: Pair): Position => [
      tail[0] + forwardX * forward - forwardZ * right,
      LEVELS.paint,
      tail[1] + forwardZ * forward + forwardX * right,
    ];
    const draw = (...corners: [Pair, Pair, Pair]): void => {
      this.#batch.triangle(material, [point(corners[0]), point(corners[1]), point(corners[2])]);
    };
    const isStraight = kind.startsWith('g');
    const shaft = length - (isStraight ? 1.3 : 1.5);
    draw([-0.09, 0], [0.09, 0], [0.09, shaft]);
    draw([-0.09, 0], [0.09, shaft], [-0.09, shaft]);
    if (isStraight) draw([-0.32, length - 1.4], [0.32, length - 1.4], [0, length]);
    for (const letter of kind)
      if (letter !== 'g') {
        const side = letter === 'l' ? -1 : 1;
        const bend = isStraight ? length - 2.6 : length - 1.5;
        draw([-0.09 * side, bend], [0.09 * side, bend - 0.3], [0.62 * side, bend + 0.75]);
        draw([-0.09 * side, bend], [0.62 * side, bend + 0.75], [0.5 * side, bend + 0.95]);
        draw([0.3 * side, bend + 1.15], [0.85 * side, bend + 0.45], [1.02 * side, bend + 1.55]);
      }
  }

  /** Area closed by two lines and filled with slanting stripes */
  hatch(left: readonly [Pair, Pair], right: readonly [Pair, Pair], count: number): void {
    const white = this.materials.white;
    this.line(left, { width: 0.16, material: white });
    this.line(right, { width: 0.16, material: white });
    const [first, second] = left;
    const [third, fourth] = right;
    const point = (from: Pair, to: Pair, share: number): Position => [
      from[0] + (to[0] - from[0]) * share,
      LEVELS.paint,
      from[1] + (to[1] - from[1]) * share,
    ];
    for (let i = 1; i < count; i++) {
      const share = i / count;
      const end = Math.min(1, share + 0.55 / count);
      const [startRight, endRight] = [Math.min(1, share + 1.1 / count), Math.min(1, end + 1.1 / count)];
      this.#batch.quad(white, [
        point(first, second, share),
        point(first, second, end),
        point(third, fourth, endRight),
        point(third, fourth, startRight),
      ]);
    }
  }

  /** Painted word at a place, reading in `direction` */
  word(
    word: keyof typeof WORD_AREAS,
    [x, z]: Pair,
    [directionX, directionZ]: Pair,
    [width, height]: Pair,
  ): void {
    const [from, to] = WORD_AREAS[word];
    const point = (right: number, forward: number): Position => [
      x - directionZ * right + directionX * forward,
      LEVELS.paint,
      z + directionX * right + directionZ * forward,
    ];
    const corners = [
      point(-width / 2, -height / 2),
      point(width / 2, -height / 2),
      point(width / 2, height / 2),
      point(-width / 2, height / 2),
    ] as const;
    const words = this.materials.words;
    this.#batch.triangle(words, [corners[0], corners[1], corners[2]], [from, 0, to, 0, to, 1]);
    this.#batch.triangle(words, [corners[0], corners[2], corners[3]], [from, 0, to, 1, from, 1]);
  }
}
