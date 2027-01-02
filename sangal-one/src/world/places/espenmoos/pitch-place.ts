import type { PitchContent } from '../../../content/schemas/espenmoos';

/** A place on a pitch: `along` its long side, `across` it, from its middle */
export const placeOnPitch = (
  { centre: [x, z], axis: [dx, dz] }: PitchContent,
  along: number,
  across: number,
): [x: number, z: number] => [x + dx * along - dz * across, z + dz * along + dx * across];

/** The four corners around the middle, `out` from the ends and sides, `trim` less on the south side */
export function cornersOf(
  pitch: PitchContent,
  out: number,
  trim: (side: number) => number,
): [number, number][] {
  return (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).map(([end, side]) =>
    placeOnPitch(pitch, end * (pitch.width / 2 + out), side * (pitch.height / 2 + out - trim(side))),
  );
}
