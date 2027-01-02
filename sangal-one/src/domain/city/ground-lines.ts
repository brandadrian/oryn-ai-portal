import type { FlatLine, TilePlace } from './tile';

/** Distance between two checks, in centimetres */
const CHECK_EVERY_CM = 250;
/** Higher parts of a bridge are not painted onto the ground */
const ON_GROUND_M = 0.7;

/** Places along a line that are at most 2.5 m apart, as x and z. */
function* pointsAlong(line: FlatLine): Generator<[x: number, z: number]> {
  for (let i = 2; i < line.length; i += 2) {
    const [fromX = 0, fromZ = 0, toX = 0, toZ = 0] = line.slice(i - 2, i + 2);
    const steps = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / CHECK_EVERY_CM) || 1;
    for (let step = i > 2 ? 1 : 0; step <= steps; step++)
      yield [fromX + ((toX - fromX) * step) / steps, fromZ + ((toZ - fromZ) * step) / steps];
  }
}

/** Parts of a bridge that lie on the ground. `heightAbove` is the height of the bridge above the ground. */
export function partsOnGround(
  line: FlatLine,
  { cx, cz }: TilePlace,
  heightAbove: (x: number, z: number) => number,
): number[][] {
  const parts: number[][] = [];
  let part: number[] = [];
  for (const [x, z] of pointsAlong(line)) {
    if (heightAbove(cx + x / 100, cz + z / 100) < ON_GROUND_M) {
      if (!part.length) parts.push(part);
      part.push(x, z);
    } else part = [];
  }
  return parts.filter(({ length }) => length > 2);
}
