import type { Position } from '../../shared/geometry';

type PicturePlace = readonly [across: number, up: number];
interface Corner {
  at: Readonly<Position>;
  picture: PicturePlace;
}
type Triangle = readonly [Corner, Corner, Corner];

/** Longer sides would cut through the hills */
const LONGEST_SIDE_M = 3;
const MOST_SPLITS = 14;
/** Keeps divided areas a little above the ground below them */
const LIFT_M = 0.05;

const sideLength = ({ at: [x, , z] }: Corner, { at: [toX, , toZ] }: Corner): number =>
  Math.hypot(x - toX, z - toZ);

const middleOf = ({ at: [x, y, z], picture }: Corner, other: Corner): Corner => ({
  at: [(x + other.at[0]) / 2, (y + other.at[1]) / 2, (z + other.at[2]) / 2],
  picture: [(picture[0] + other.picture[0]) / 2, (picture[1] + other.picture[1]) / 2],
});

/** Cuts the triangle in two at the middle of its longest side, or returns null if it is small enough. */
function splitLongest([first, second, third]: Triangle): [Triangle, Triangle] | null {
  const sides = [sideLength(first, second), sideLength(second, third), sideLength(third, first)];
  const longest = Math.max(...sides);
  if (longest <= LONGEST_SIDE_M) return null;
  if (longest === sides[0]) {
    const middle = middleOf(first, second);
    return [[first, middle, third], [middle, second, third]]; // prettier-ignore
  }
  if (longest === sides[1]) {
    const middle = middleOf(second, third);
    return [[first, second, middle], [first, middle, third]]; // prettier-ignore
  }
  const middle = middleOf(third, first);
  return [[first, second, middle], [middle, second, third]]; // prettier-ignore
}

/**
 * Lays triangles onto the ground: their heights become heights above it. With `isDivided` large triangles are
 * divided, so that streets and meadows follow the hills.
 */
export function drapeTriangles(
  positions: readonly number[],
  uvs: readonly number[],
  isDivided: boolean,
  groundAt: (x: number, z: number) => number,
): [positions: number[], uvs: number[]] {
  const draped: [number[], number[]] = [[], []];
  const lift = isDivided ? LIFT_M : 0;
  const add = (triangle: Triangle, splits: number): void => {
    const halves = isDivided && splits < MOST_SPLITS ? splitLongest(triangle) : null;
    if (halves) {
      for (const half of halves) add(half, splits + 1);
      return;
    }
    for (const { at, picture } of triangle) {
      const [x, y, z] = at;
      draped[0].push(x, y + groundAt(x, z) + lift, z);
      draped[1].push(...picture);
    }
  };
  const cornerAt = (index: number): Corner => ({
    at: [positions[index * 3] ?? 0, positions[index * 3 + 1] ?? 0, positions[index * 3 + 2] ?? 0],
    picture: [uvs[index * 2] ?? 0, uvs[index * 2 + 1] ?? 0],
  });
  for (let corner = 0; corner * 3 < positions.length; corner += 3)
    add([cornerAt(corner), cornerAt(corner + 1), cornerAt(corner + 2)], 0);
  return draped;
}
