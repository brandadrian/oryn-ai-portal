// Shapes of the room with their light already in the colours of the corners. The sun does not reach the room, and this way
// all of it is one mesh with one material
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { placeIn, type PictureName } from './picture';

/** Along the front, into the house and up from the floor, see layout.ts */
export type RoomPoint = readonly [along: number, depth: number, up: number];
type Point3 = [number, number, number];

export interface Lamp {
  at: RoomPoint;
  /** Linear light in red, green and blue */
  light: readonly [number, number, number];
}

export interface Look {
  color?: number;
  picture?: PictureName;
  /** Size of one repetition in metres. Without it the picture is shown once */
  repeat?: number;
  /** Shines by itself with this strength and takes no light */
  glow?: number;
}

const SKY = [0.3, 0.27, 0.25] as const;
const GROUND = [0.13, 0.11, 0.09] as const;
/** Large faces are divided, so that the light of the lamps fades on them */
const CELL_M = 0.55;
const WHITE = 0xffffff;

const plus = (point: RoomPoint, side: RoomPoint, share: number): Point3 => [
  point[0] + side[0] * share,
  point[1] + side[1] * share,
  point[2] + side[2] * share,
];
const lengthOf = (side: RoomPoint): number => Math.hypot(...side);

export class LitShapes {
  readonly #positions: number[] = [];
  readonly #colors: number[] = [];
  readonly #uvs: number[] = [];
  readonly #lamps: readonly Lamp[];
  readonly #place: (point: RoomPoint) => readonly number[];
  readonly #tint = new Color();

  constructor(lamps: readonly Lamp[], place: (point: RoomPoint) => readonly number[]) {
    this.#lamps = lamps;
    this.#place = place;
  }

  #lightAt(point: RoomPoint, normal: RoomPoint): Point3 {
    const share = (normal[2] + 1) / 2;
    const sum = SKY.map((sky, i) => sky * share + (GROUND[i] ?? 0) * (1 - share)) as Point3;
    for (const { at, light } of this.#lamps) {
      const way: Point3 = [at[0] - point[0], at[1] - point[1], at[2] - point[2]];
      const distance = lengthOf(way) || 0.01;
      const facing = (way[0] * normal[0] + way[1] * normal[1] + way[2] * normal[2]) / distance;
      if (facing <= 0) continue;
      for (const i of [0, 1, 2] as const) sum[i] += (light[i] * facing) / (0.5 + distance * distance);
    }
    return sum;
  }

  #corner(
    point: RoomPoint,
    normal: RoomPoint,
    [pictureX, pictureY]: readonly [number, number],
    look: Look,
  ): void {
    this.#positions.push(...this.#place(point));
    this.#uvs.push(pictureX, pictureY);
    const light = look.glow === undefined ? this.#lightAt(point, normal) : [look.glow, look.glow, look.glow];
    const { r, g, b } = this.#tint.set(look.color ?? WHITE);
    this.#colors.push(r * (light[0] ?? 0), g * (light[1] ?? 0), b * (light[2] ?? 0));
  }

  /** A face from its corner and both sides, `normal` is where it looks. */
  face(from: RoomPoint, across: RoomPoint, up: RoomPoint, normal: RoomPoint, look: Look): void {
    const { picture = 'plain', repeat } = look;
    const [wide, high] = [lengthOf(across), lengthOf(up)];
    const step = repeat ?? CELL_M;
    const cells = (length: number): number[] => {
      const count = Math.max(1, Math.ceil(length / step - 0.001));
      return Array.from({ length: count + 1 }, (_, i) =>
        repeat === undefined ? i / count : Math.min(1, (i * step) / length),
      );
    };
    const [columns, rows] = [cells(wide), cells(high)];
    const pictureAt = (share: number, start: number, length: number): number =>
      repeat === undefined ? share : ((share - start) * length) / repeat;
    for (let i = 1; i < columns.length; i++)
      for (let j = 1; j < rows.length; j++) {
        const [left = 0, right = 1, low = 0, top = 1] = [columns[i - 1], columns[i], rows[j - 1], rows[j]];
        for (const [x, y] of [
          [left, low],
          [right, low],
          [right, top],
          [left, low],
          [right, top],
          [left, top],
        ] as const)
          this.#corner(
            plus(plus(from, across, x), up, y),
            normal,
            placeIn(picture, pictureAt(x, left, wide), pictureAt(y, low, high)),
            look,
          );
      }
  }

  /** Box between two corners. */
  box([x0, d0, h0]: RoomPoint, [x1, d1, h1]: RoomPoint, look: Look): void {
    const [wide, deep, high]: RoomPoint[] = [
      [x1 - x0, 0, 0],
      [0, d1 - d0, 0],
      [0, 0, h1 - h0],
    ];
    if (!wide || !deep || !high) return;
    this.face([x0, d0, h0], wide, high, [0, -1, 0], look);
    this.face([x0, d1, h0], wide, high, [0, 1, 0], look);
    this.face([x0, d0, h0], deep, high, [-1, 0, 0], look);
    this.face([x1, d0, h0], deep, high, [1, 0, 0], look);
    this.face([x0, d0, h1], wide, deep, [0, 0, 1], look);
    this.face([x0, d0, h0], wide, deep, [0, 0, -1], look);
  }

  /** Round body around an upright axis. `outline` goes from the bottom to the top as radius and height. */
  round(
    [along, depth, foot]: RoomPoint,
    outline: readonly (readonly [number, number])[],
    look: Look,
    sides = 12,
  ): void {
    const edge = (i: number): readonly [number, number] => {
      const turn = (i / sides) * 2 * Math.PI;
      return [Math.cos(turn), Math.sin(turn)];
    };
    const at = (
      [cos, sin]: readonly [number, number],
      [radius, up]: readonly [number, number],
    ): RoomPoint => [along + cos * radius, depth + sin * radius, foot + up];
    const picture = look.picture ?? 'plain';
    const [lowest, highest] = [outline[0]?.[1] ?? 0, outline.at(-1)?.[1] ?? 1];
    const share = (up: number): number => (up - lowest) / (highest - lowest || 1);
    for (let i = 0; i < sides; i++)
      for (let j = 1; j < outline.length; j++) {
        const [low = [0, 0], top = [0, 0]] = [outline[j - 1], outline[j]];
        const [left, right] = [edge(i), edge(i + 1)];
        // Leans outwards or inwards with the outline
        const slope = Math.atan2(low[0] - top[0], top[1] - low[1]);
        const normal = ([cos, sin]: readonly [number, number]): RoomPoint => [
          cos * Math.cos(slope),
          sin * Math.cos(slope),
          Math.sin(slope),
        ];
        for (const [side, end, across] of [
          [left, low, i],
          [right, low, i + 1],
          [right, top, i + 1],
          [left, low, i],
          [right, top, i + 1],
          [left, top, i],
        ] as const)
          this.#corner(at(side, end), normal(side), placeIn(picture, across / sides, share(end[1])), look);
      }
  }

  /** Single leaf */
  leaf(corners: readonly [RoomPoint, RoomPoint, RoomPoint], look: Look): void {
    for (const corner of corners) this.#corner(corner, [0, 0, 1], placeIn('plain', 0.5, 0.5), look);
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.#positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.#colors, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.#uvs, 2));
    return geometry;
  }
}
