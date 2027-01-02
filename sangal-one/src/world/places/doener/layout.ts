// Measures of the shop in metres. `along` counts from the left end of the front, `depth` from the front into the house,
// `up` from the floor inside. Invented, because no picture of the shop was found
import type { DoenerContent } from '../../../content/schemas/doener';
import { LineFrame, type Point, type Position } from '../../../shared/geometry';
import type { Opening } from '../../../domain/city/wall-opening';

/** Rectangle on the floor */
export interface FloorArea {
  along: readonly [from: number, to: number];
  depth: readonly [from: number, to: number];
}

export const ROOM = { left: 0.42, right: 5.34, front: 0.3, back: 9.4, height: 2.86 };
/** What is missing in the front of the house. Everything of the painted front inside it is removed */
export const OPENING: Opening = { left: 0.48, right: 5.47, bottom: 0, top: 3.34 };
export const DOOR = { from: 0.56, to: 1.86, height: 2.3 };
export const WINDOW = { from: 1.96, to: 5.24, sill: 0.45 };
/** The front of the counter faces the guests on the left */
export const COUNTER = { along: 3.5, width: 0.68, from: 1.5, to: 6.3, height: 1.08 };
export const SPIT = { along: 4.86, depth: 1.35 };
export const HOST: { along: number; depth: number } = { along: 4.52, depth: 2.55 };
/** Before the counter, where the Döner is ordered */
export const GUEST: { along: number; depth: number } = { along: 2.95, depth: 2.55 };
export const TABLES = { along: 1.36, depths: [3.1, 4.5, 5.9] };
export const LOUNGE = { along: 2.9, depth: 8.1 };

/** Nobody walks through the furniture */
export const FURNITURE: readonly FloorArea[] = [
  { along: [3.42, 5.4], depth: [1.1, 6.36] },
  { along: [0.4, 2.1], depth: [2.45, 6.55] },
  { along: [1.55, 4.25], depth: [7.65, 8.55] },
  { along: [4.55, 5.4], depth: [6.5, 7.4] },
];

/** Places of the shop in the city */
export class ShopPlace {
  readonly frame: LineFrame;
  readonly floor: number;

  constructor({ front, floor }: Pick<DoenerContent, 'front' | 'floor'>) {
    const [from, to] = [front.from, front.to].map(([x, z]) => ({ x, z }));
    this.frame = LineFrame.between(from as Point, to as Point);
    this.floor = floor;
  }

  at(along: number, depth: number, up: number): Position {
    return this.frame.at(along, -depth, this.floor + up);
  }

  pointAt(along: number, depth: number): Point {
    return this.frame.pointAt(along, -depth);
  }

  isInside({ x, z }: Point): boolean {
    const [along, depth] = [this.frame.alongOf(x, z), -this.frame.acrossOf(x, z)];
    return along > ROOM.left && along < ROOM.right && depth > ROOM.front && depth < ROOM.back;
  }
}
