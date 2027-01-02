import type { Facade } from './facade';
import { drawClassicWindow } from './windows';

export const CREAM = 0xf1eadb;
export const SHADE = 0xd9d0bd;
export const LIGHT = 0xe9e0cf;

/** Arched window with mullions, keystone and, if wanted, a sill */
export function drawRing(
  facade: Facade,
  [middle, y]: readonly [number, number],
  [width, height]: readonly [number, number],
  hasSill = false,
): void {
  drawClassicWindow(facade, [middle, y], [width, height], { color: SHADE, style: 'bogen' });
  for (const side of [-1, 1])
    facade.put('part', [middle + (side * width) / 6, y, 0.1], [0.06, height * 0.92, 0.05], 0xf4f1ea);
  facade.put('part', [middle, y + height / 2 + 0.15, 0.16], [0.5, 0.6, 0.4], SHADE);
  if (hasSill) facade.put('part', [middle, y - height / 2 - 0.35, 0.2], [width * 1.25, 0.5, 0.45], SHADE);
}
