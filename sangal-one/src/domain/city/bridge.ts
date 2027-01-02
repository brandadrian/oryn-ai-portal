// Shape of a bridge from its line, and where people and vehicles can stand on it
import { distanceBetween, LineFrame, type Point } from '../../shared/geometry';
import { createStrip, type LevelMap } from '../levels/level-map';

export type BridgeStyle = 'arch' | 'stone' | 'viaduct' | 'truss';
export type BridgeCorner = readonly [x: number, z: number, height: number];

export interface BridgeShape {
  kind: string;
  name: string;
  style?: BridgeStyle;
  halfWidth: number;
  thickness: number;
  line: readonly BridgeCorner[];
  piers: readonly (readonly [x: number, z: number, ground: number, height: number, direction: number])[];
  /** Left and right edge of everything that the piers carry */
  reach: readonly [left: number, right: number];
}

/** At a bend the edges go in this direction, `extra` is how far the outer one reaches beyond the corner. */
export interface Mitre {
  x: number;
  z: number;
  extra: number;
}

/** Straight piece between two corners */
export interface BridgePiece {
  start: BridgeCorner;
  end: BridgeCorner;
  frame: LineFrame;
  length: number;
  /** Length of everything before it */
  before: number;
  /** Length of the whole bridge */
  total: number;
  startMitre: Mitre;
  endMitre: Mitre;
}

export class Pier extends LineFrame {
  /** Height of the place it stands on */
  readonly foot: number;
  readonly top: number;
  /** Stands on the great arch, not on the ground */
  readonly isOnArch: boolean;

  constructor(frame: LineFrame, foot: number, top: number, isOnArch = false) {
    super(frame, frame.ux, frame.uz);
    this.foot = foot;
    this.top = top;
    this.isOnArch = isOnArch;
  }
}

/** One great arch over a valley, its piers stand on it */
export class GreatArch {
  /** Lowest pier, in the middle */
  readonly middle: Pier;
  readonly crown: number;
  readonly #rise: number;

  constructor(piers: readonly [Pier, ...Pier[]]) {
    this.middle = piers.reduce((lowest, pier) => (pier.foot < lowest.foot ? pier : lowest), piers[0]);
    this.crown = this.middle.top - 1.2;
    this.#rise = this.crown - (this.middle.foot + 7);
  }

  heightAt(along: number): number {
    return this.crown - this.#rise * (along / GREAT_ARCH_RADIUS_M) ** 2;
  }

  /** Piers between the ends of the arch stand on it. */
  carry(pier: Pier): Pier {
    const along = this.middle.alongOf(pier.x, pier.z);
    if (Math.abs(along) >= GREAT_ARCH_RADIUS_M - 4) return pier;
    return new Pier(pier, this.heightAt(along) + 1.5, pier.top, true);
  }
}

export const GREAT_ARCH_RADIUS_M = 67;
const SHARPEST_MITRE = 2;
const PIER_LOOK_UP_M = 7;
const ABOVE_LINE_M = 0.04;

interface Direction {
  ux: number;
  uz: number;
  length: number;
}

function directionBetween([fromX, fromZ]: BridgeCorner, [toX, toZ]: BridgeCorner): Direction {
  const [x, z] = [toX - fromX, toZ - fromZ];
  const length = Math.hypot(x, z) || 1;
  return { ux: x / length, uz: z / length, length };
}

function mitreBetween(before: Direction, after: Direction): Mitre {
  const [x, z] = [before.ux + after.ux, before.uz + after.uz];
  const length = Math.hypot(x, z) || 1;
  const cosine = (x * after.ux + z * after.uz) / length;
  const stretch = Math.min(SHARPEST_MITRE, 1 / Math.max(0.3, cosine));
  return {
    x: (-z / length) * stretch,
    z: (x / length) * stretch,
    extra: Math.sqrt(Math.max(0, stretch * stretch - 1)),
  };
}

export function piecesOf(line: readonly BridgeCorner[]): BridgePiece[] {
  const pairs = line.slice(1).map((end, i) => ({ start: line[i] ?? end, end }));
  const directions = pairs.map(({ start, end }) => directionBetween(start, end));
  const total = directions.reduce((sum, { length }) => sum + length, 0);
  let before = 0;
  return pairs.map(({ start, end }, i) => {
    const own = directions[i] ?? directionBetween(start, end);
    const piece: BridgePiece = {
      start,
      end,
      frame: new LineFrame({ x: start[0], z: start[1] }, own.ux, own.uz),
      length: own.length,
      before,
      total,
      startMitre: mitreBetween(directions[i - 1] ?? own, own),
      endMitre: mitreBetween(own, directions[i + 1] ?? own),
    };
    before += own.length;
    return piece;
  });
}

export const isArched = (style: BridgeStyle | undefined): boolean => style === 'stone' || style === 'viaduct';

export const piersOf = ({ piers, thickness }: BridgeShape): Pier[] =>
  piers.map(
    ([x, z, ground, height, direction]) =>
      new Pier(
        new LineFrame({ x, z }, Math.sin(direction), -Math.cos(direction)),
        ground,
        height - thickness,
      ),
  );

/** Piers in their order along the bridge, with both ends of the bridge. */
export function archEndsOf({ line, thickness }: BridgeShape, piers: readonly [Pier, ...Pier[]]): Pier[] {
  const [first] = piers;
  const along = (pier: Point) => first.alongOf(pier.x, pier.z);
  const byPlace = (one: Pier, other: Pier) => along(one) - along(other);
  const ends = [line[0], line.at(-1)].flatMap((corner) => {
    if (!corner) return [];
    const [x, z, height] = corner;
    return new Pier(new LineFrame({ x, z }, first.ux, first.uz), height, height - thickness);
  });
  const [start, end] = ends.sort(byPlace);
  return [start, ...[...piers].sort(byPlace), end].filter((pier) => pier !== undefined);
}

export function addPiecesToLevels(
  levels: LevelMap,
  shape: BridgeShape,
  pieces: readonly BridgePiece[],
): void {
  const { name, thickness, halfWidth } = shape;
  for (const [i, { start, end, startMitre, endMitre }] of pieces.entries())
    levels.addStrip(
      createStrip({
        from: { x: start[0], z: start[1] },
        to: { x: end[0], z: end[1] },
        startHeight: start[2] + ABOVE_LINE_M,
        endHeight: end[2] + ABOVE_LINE_M,
        halfWidth,
        thick: thickness,
        name,
        before: i ? startMitre.extra * halfWidth + 0.05 : 0.4,
        after: i < pieces.length - 1 ? endMitre.extra * halfWidth + 0.05 : 0.4,
      }),
    );
}

const halfLengthOf = (style: BridgeStyle | undefined): number => {
  if (isArched(style)) return 1.9;
  return style === 'truss' ? 2.6 : 0.95;
};

export function addPiersToLevels(
  levels: LevelMap,
  { style, reach }: BridgeShape,
  piers: readonly Pier[],
): void {
  const [left, right] = reach;
  const size = { halfLength: halfLengthOf(style), halfWidth: (right - left) / 2 };
  for (const pier of piers)
    if (!pier.isOnArch)
      levels.addPost(
        { frame: pier.shifted(0, (left + right) / 2), ...size, top: pier.top },
        pier,
        PIER_LOOK_UP_M,
      );
}

/** Nobody walks through the feet of the great arch. */
export function addArchToLevels(levels: LevelMap, { reach }: BridgeShape, arch: GreatArch): void {
  for (const end of [-GREAT_ARCH_RADIUS_M, GREAT_ARCH_RADIUS_M]) {
    const frame = arch.middle.shifted(end);
    levels.addPost({ frame, halfLength: 3, halfWidth: (reach[1] - reach[0]) / 2, top: arch.crown }, frame, 6);
  }
}

export const middleOf = (from: Point, to: Point): Point => ({
  x: (from.x + to.x) / 2,
  z: (from.z + to.z) / 2,
});

/** Frame from one pier to the next and the distance between them. */
export function spanBetween(from: Point, to: Point): { frame: LineFrame; length: number } {
  return { frame: LineFrame.between(from, to), length: distanceBetween(from, to) };
}
