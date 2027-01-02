import type { Material } from 'three';
import type { MarketFace } from './market-face';
import type { PhotoFront, Pixels } from './photo-front';
import { drawArea, type PhotoKit } from './photo-kit';

export interface Awning {
  left: number;
  right: number;
  top: number;
  bottom: number;
  out: number;
}

/** Striped awning on a wall, in metres: from left to right, top and bottom edge and how far it leans out */
export function drawFaceAwning(
  kit: PhotoKit,
  face: MarketFace,
  { left, right, top, bottom, out }: Awning,
  [color, second = color]: [string, string?],
): void {
  const { area } = kit.sheet.add('stoff' + color + second, 192, (context, width, height) => {
    for (let i = 0; i < 12; i++) {
      context.fillStyle = i % 2 ? color : second;
      context.fillRect((i * width) / 12, 0, width / 12 + 1, height);
    }
  });
  const count = Math.max(1, Math.round((right - left) / 3));
  const piece = (right - left) / count;
  for (let i = 0; i < count; i++) {
    const start = left + i * piece;
    const end = start + piece;
    drawArea(kit, area, [
      face.at(start, bottom, out),
      face.at(end, bottom, out),
      face.at(end, top, 0.16),
      face.at(start, top, 0.16),
    ]);
    drawArea(kit, area, [
      face.at(start, bottom - 0.24, out + 0.02),
      face.at(end, bottom - 0.24, out + 0.02),
      face.at(end, bottom, out),
      face.at(start, bottom, out),
    ]);
  }
  face.part([(left + right) / 2, top + 0.03, 0.12], [right - left + 0.1, 0.14, 0.24], 0x8b8d8c);
}

/** Striped awning over a shop of a front drawn after a photo */
export function drawAwning(
  front: PhotoFront,
  columns: Pixels,
  rows: Pixels,
  out: number,
  colors: [string, string?],
): void {
  const awning = {
    left: front.across(columns[0]),
    right: front.across(columns[1]),
    top: front.up(rows[0]),
    bottom: front.up(rows[1]),
    out,
  };
  drawFaceAwning(front.kit, front.face, awning, colors);
}

/** Triangular gable with its roof over the front */
export function drawGable(
  front: PhotoFront,
  columns: Pixels,
  rows: Pixels,
  colors: [number, Material],
  out = 0.3,
): void {
  const [color, wall] = colors;
  const { site, slateRoof } = front.kit;
  const [left, right] = [front.across(columns[0]), front.across(columns[1])];
  const [low, high] = [front.up(rows[1]), front.up(rows[0])];
  const middle = (left + right) / 2;
  const width = right - left;
  const edge = Math.hypot(width / 2, high - low);
  site.batch.triangle(
    wall,
    [front.at(left, low, out), front.at(right, low, out), front.at(middle, high, out)],
    [0, 0, width / 3, 0, width / 6, (high - low) / 3],
  );
  for (const side of [-1, 1]) {
    front.part(
      [middle + (side * width) / 4, (low + high) / 2 + 0.05, out - 0.05],
      [edge + 0.15, 0.16, 0.5],
      color,
      -side * Math.atan2(high - low, width / 2),
    );
    site.batch.quad(
      slateRoof,
      [
        front.at(middle, high + 0.1, out + 0.15),
        front.at(middle + side * (width / 2 + 0.15), low + 0.02, out + 0.15),
        front.at(middle + side * (width / 2 + 0.15), low + 0.02, -2),
        front.at(middle, high + 0.1, -3.4),
      ],
      1,
      1,
    );
  }
  front.part([middle, low, out - 0.03], [width + 0.2, 0.16, 0.5], color);
}

/** `count` places evenly from one to the other */
export const evenly = (from: number, to: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));
