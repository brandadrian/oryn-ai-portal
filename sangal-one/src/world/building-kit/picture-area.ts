import type { Material } from 'three';
import type { CityBatch } from './city-batch';
import type { Corners } from './face-batch';
import type { WallFrame, WallPlace } from './wall-frame';

/** Part of a shared picture, from 0 to 1 */
export interface PictureArea {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export interface Picture {
  material: Material;
  area: PictureArea;
}

/** Corners from the bottom left, counter-clockwise. */
export function drawPicture(batch: CityBatch, { material, area }: Picture, corners: Corners): void {
  const [first, second, third, fourth] = corners;
  const { left, right, top, bottom } = area;
  batch.triangle(material, [first, second, third], [left, bottom, right, bottom, right, top]);
  batch.triangle(material, [first, third, fourth], [left, bottom, right, top, left, top]);
}

/** A picture flat on a wall, `place` is its middle. */
export function drawWallPicture(
  frame: WallFrame,
  picture: Picture,
  [along, up, out]: WallPlace,
  [width, height]: readonly [width: number, height: number],
): void {
  const [left, right] = [along - width / 2, along + width / 2];
  const [bottom, top] = [up - height / 2, up + height / 2];
  drawPicture(frame.batch, picture, [
    frame.at(left, bottom, out),
    frame.at(right, bottom, out),
    frame.at(right, top, out),
    frame.at(left, top, out),
  ]);
}
