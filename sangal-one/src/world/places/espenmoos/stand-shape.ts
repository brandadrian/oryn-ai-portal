import type { EspenmoosContent } from '../../../content/schemas/espenmoos';
import type { Position } from '../../../shared/geometry';

type Row = readonly number[];

/** Value of a table with rising first column, at `at`, straight between two rows */
function interpolate(table: readonly Row[], at: number): Row {
  for (let i = 1; i < table.length; i++) {
    const before = table[i - 1] ?? [];
    const after = table[i] ?? [];
    if (at <= (after[0] ?? 0)) {
      const share = (at - (before[0] ?? 0)) / ((after[0] ?? 0) - (before[0] ?? 0));
      return before.map((value, column) => value + ((after[column] ?? 0) - value) * share);
    }
  }
  return table.at(-1) ?? [];
}

/** One field of the roof: along the front, height there, and along, back and height at the back */
export type Field = readonly [
  along: number,
  front: number,
  backAlong: number,
  back: number,
  backHeight: number,
];

/** The main stand: front edge, heights of the eaves and the surveyed outline at the back */
export class StandShape {
  readonly length: number;
  readonly floor: number;
  /** Direction of the parts of the stand */
  readonly turn: number;
  readonly #front: readonly Row[];
  readonly #back: Row[];
  readonly #start: readonly [number, number];
  readonly #direction: readonly [number, number];

  constructor({ frontEdge, direction, length, floor, frontHeights, backOutline }: EspenmoosContent['stand']) {
    this.#start = frontEdge;
    this.#direction = direction;
    this.#front = frontHeights;
    this.length = length;
    this.floor = floor;
    this.turn = -Math.atan2(direction[1], direction[0]) + Math.PI;
    this.#back = backOutline.map(([x, z, height]) => {
      const east = x - frontEdge[0];
      const south = z - frontEdge[1];
      return [
        east * direction[0] + south * direction[1],
        -east * direction[1] + south * direction[0],
        height,
      ];
    });
    this.#back.unshift([0, 0, -13.8]);
    this.#back.push([length, 0, -13.8]);
  }

  /** `along` the front, `back` behind it */
  at(along: number, back: number, height: number): Position {
    const [x, z] = this.#start;
    const [dx, dz] = this.#direction;
    return [x + dx * along - dz * back, height, z + dz * along + dx * back];
  }

  /** Height of the eaves at the front */
  frontHeight(along: number): number {
    return interpolate(this.#front, along)[1] ?? 0;
  }

  /** How far the stand reaches back */
  depth(along: number): number {
    const first = this.#back[0]?.[0] ?? 0;
    const last = this.#back.at(-1)?.[0] ?? 0;
    return interpolate(this.#back, Math.max(first, Math.min(last, along)))[1] ?? 0;
  }

  /** Fields of the same length: the place at the back for every place at the front */
  field(share: number): Field {
    const along = share * this.length;
    const first = this.#back[0]?.[0] ?? 0;
    const last = this.#back.at(-1)?.[0] ?? 0;
    const [backAlong = 0, back = 0, height = 0] = interpolate(
      this.#back,
      first + (1e-3 + share * 0.998) * (last - first),
    );
    return [along, this.frontHeight(along), backAlong, back, height];
  }
}
