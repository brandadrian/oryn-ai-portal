import type { Point } from '../../shared/geometry';

const RADIANS_PER_PIXEL = 0.004;
const LOWEST_PITCH = -1;
const HIGHEST_PITCH = 1.45;

/** How far the view turns when the mouse moves this many pixels. */
export const lookTurn = (pixels: number): number => pixels * RADIANS_PER_PIXEL;

export const lookPitch = (pitch: number, pixels: number): number =>
  Math.max(LOWEST_PITCH, Math.min(HIGHEST_PITCH, pitch - pixels * RADIANS_PER_PIXEL));

/** Direction of view from one place to another: 0 looks north (-z), a quarter turn looks east (+x). */
export const viewTowards = (from: Point, to: Point): number => Math.atan2(to.x - from.x, from.z - to.z);
