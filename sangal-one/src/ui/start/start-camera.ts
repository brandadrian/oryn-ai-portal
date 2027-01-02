import type { Point } from '../../shared/geometry';
import type { Size } from '../../domain/map/map-view';

export interface StartCamera extends Point {
  /** Metres above the feet of the player */
  height: number;
  pitch: number;
  yaw: number;
  distance: number;
}

const HEIGHT_M = 1.42;
const SWAY = 0.16;
const SWAY_SPEED = 0.00022;

/** The camera stands in front of the player, who is beside the panel. On an upright phone the player is above it. */
export function startCameraFor(player: Point & { angle: number }, screen: Size, now: number): StartCamera {
  const isWide = screen.width > screen.height;
  const yaw = player.angle + SWAY * Math.sin(now * SWAY_SPEED);
  const distance = isWide ? 2.55 : 3.3;
  const shift = isWide ? -Math.min(0.5, ((0.28 * screen.width) / screen.height) * 0.62) : 0;
  return {
    x: player.x - Math.sin(yaw) * distance,
    z: player.z + Math.cos(yaw) * distance,
    height: HEIGHT_M,
    pitch: isWide ? -0.06 : -0.36,
    yaw: -(yaw + shift),
    distance,
  };
}
