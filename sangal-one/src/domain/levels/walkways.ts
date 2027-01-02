// Floors inside houses that somebody can walk into. They lie below the sloping ground around them
import { LineFrame, type Point } from '../../shared/geometry';
import { createStrip, type LevelMap } from './level-map';

type Spot = readonly [x: number, height: number, z: number];

export interface Walkways {
  /** Shown as the name of the place */
  name: string;
  floors: readonly { from: Spot; to: Spot; halfWidth: number }[];
  /** Here the ground is cut open. Nobody can walk where no floor lies in an opening */
  openings: readonly { from: readonly [number, number]; to: readonly [number, number]; halfWidth: number }[];
}

const pointOf = ([x, , z]: Spot): Point => ({ x, z });

export function addWalkways(levels: LevelMap, { name, floors, openings }: Walkways): void {
  for (const { from, to, halfWidth } of floors)
    levels.addStrip(
      createStrip({
        from: pointOf(from),
        to: pointOf(to),
        startHeight: from[1],
        endHeight: to[1],
        halfWidth,
        name,
        under: true,
        roofed: true,
      }),
    );
  for (const { from, to, halfWidth } of openings) {
    const [start, end] = [
      { x: from[0], z: from[1] },
      { x: to[0], z: to[1] },
    ];
    const halfLength = Math.hypot(end.x - start.x, end.z - start.z) / 2;
    levels.addHole({ frame: LineFrame.between(start, end).shifted(halfLength), halfLength, halfWidth });
  }
}
