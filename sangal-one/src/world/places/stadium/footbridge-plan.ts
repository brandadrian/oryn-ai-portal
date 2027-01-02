// The four steel footbridges of the stadium: places from the map, sizes and stairs from the aerial photo.
// They are level from the terrace to their far end, where a stair leads down. Places are those of the game
import { LineFrame, type Point } from '../../../shared/geometry';
import { createStrip, type LevelMap } from '../../../domain/levels/level-map';
import { TERRACE_Y } from './terrace-plan';

export const DECK_Y = TERRACE_Y + 0.02;
export const DECK_THICKNESS_M = 0.5;
/** Height of a stair over its length */
const STAIR_SLOPE = 0.55;
/** The lowest step reaches a little into the ground */
const STAIR_INTO_GROUND_M = 0.1;

export interface Footbridge {
  name: string;
  /** On the terrace */
  from: Point;
  to: Point;
  halfWidth: number;
  floor: number;
  hasGlassRoof?: boolean;
  /** How far along the bridge its piers stand, clear of the lanes below */
  piersAt: readonly number[];
  /** Below the ground everywhere. The neighbouring tile with its heights may not be there yet */
  pierFootY: number;
  stair: {
    /** Where its upper end is: this far before the end of the bridge and this far to the right */
    before: number;
    right: number;
    /** Direction down */
    toward: Point;
    width: number;
    groundY: number;
  };
}

const BROWN = 0x85776d;
const GREY = 0x83877f;

export const FOOTBRIDGES: readonly Footbridge[] = [
  {
    name: 'north-west over the motorway',
    from: { x: -5475.5, z: 1771.1 },
    to: { x: -5506.7, z: 1696.9 },
    halfWidth: 3.6,
    floor: BROWN,
    piersAt: [16, 64, 79],
    pierFootY: -24,
    stair: { before: 0, right: 0, toward: { x: -0.39, z: -0.92 }, width: 4, groundY: -18.4 },
  },
  {
    name: 'north-east over the motorway',
    from: { x: -5342.7, z: 1715.3 },
    to: { x: -5369.2, z: 1652.6 },
    halfWidth: 4,
    floor: GREY,
    piersAt: [17, 66.5],
    pierFootY: -26.5,
    stair: { before: 1.8, right: -4, toward: { x: -0.92, z: 0.39 }, width: 3, groundY: -23.2 },
  },
  {
    name: 'south-east over Zürcher Strasse',
    from: { x: -5366.4, z: 1866.3 },
    to: { x: -5352.2, z: 1913.2 },
    halfWidth: 3.6,
    floor: BROWN,
    hasGlassRoof: true,
    piersAt: [11, 46.5],
    pierFootY: -19,
    stair: { before: 2, right: 3.6, toward: { x: -0.97, z: -0.24 }, width: 3, groundY: -17.4 },
  },
  {
    name: 'south-west over Zürcher Strasse',
    from: { x: -5438.4, z: 1870.2 },
    to: { x: -5441.4, z: 1906.3 },
    halfWidth: 3.2,
    floor: BROWN,
    piersAt: [18, 34],
    pierFootY: -19,
    stair: { before: 1.5, right: -3.2, toward: { x: 0.98, z: 0.2 }, width: 2.6, groundY: -17.2 },
  },
];

export const lengthOf = ({ from, to }: Footbridge): number => Math.hypot(to.x - from.x, to.z - from.z);

/** The bridge as a line from the terrace to its far end */
export const frameOf = ({ from, to }: Footbridge): LineFrame => LineFrame.between(from, to);

export interface StairLine {
  frame: LineFrame;
  length: number;
  foot: Point;
  bottomY: number;
}

/** The stair as a line from the bridge down to the ground */
export function stairOf(bridge: Footbridge): StairLine {
  const { before, right, toward, groundY } = bridge.stair;
  const start = frameOf(bridge).pointAt(lengthOf(bridge) - before, right);
  const bottomY = groundY - STAIR_INTO_GROUND_M;
  const length = (DECK_Y - bottomY) / STAIR_SLOPE;
  const size = Math.hypot(toward.x, toward.z);
  const frame = new LineFrame(start, toward.x / size, toward.z / size);
  return { frame, length, foot: frame.pointAt(length, 0), bottomY };
}

/** Is this place where a bridge meets the terrace? The railing has its gaps there. */
export const isAtFootbridge = (x: number, z: number): boolean =>
  FOOTBRIDGES.some((bridge) => {
    const frame = frameOf(bridge);
    const along = frame.alongOf(x, z);
    return along > -8 && along < lengthOf(bridge) && Math.abs(frame.acrossOf(x, z)) < bridge.halfWidth;
  });

const PIER_M = { half: 0.5, across: 0.6 };

/** Makes the bridges and their stairs passable, once for the whole game. */
export function addFootbridgeLevels(levels: LevelMap): void {
  for (const bridge of FOOTBRIDGES) {
    const { from, to, halfWidth, stair } = bridge;
    levels.addStrip(
      createStrip({
        from,
        to,
        startHeight: DECK_Y,
        endHeight: DECK_Y,
        halfWidth,
        thick: DECK_THICKNESS_M,
        before: 1.5,
      }),
    );
    const { frame, foot, bottomY } = stairOf(bridge);
    levels.addStrip(
      createStrip({
        from: frame.pointAt(0, 0),
        to: foot,
        startHeight: DECK_Y,
        endHeight: bottomY,
        halfWidth: stair.width / 2,
        before: 0.5,
      }),
    );
    for (const place of pierPlaces(bridge))
      levels.addPost(
        { frame: place, halfLength: PIER_M.half, halfWidth: PIER_M.across, top: DECK_Y - DECK_THICKNESS_M },
        place,
        2,
      );
  }
}

/** Two round piers stand side by side below the girders. */
export function pierPlaces(bridge: Footbridge): LineFrame[] {
  const frame = frameOf(bridge);
  return bridge.piersAt.flatMap((along) =>
    [-1, 1].map((side) => {
      const { x, z } = frame.pointAt(along, side * (bridge.halfWidth - 0.5));
      return new LineFrame({ x, z }, frame.ux, frame.uz);
    }),
  );
}
