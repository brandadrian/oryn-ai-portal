import type { Pose } from '../../../building-kit/body-collector';

/** Pose with a size, as the former scripts gave it: height and depth are the width unless given. */
export const sized = (width: number, height = width, depth = width, turn = 0): Pose => ({
  size: [width, height, depth],
  turn,
});
