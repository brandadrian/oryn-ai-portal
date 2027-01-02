import type { MeshStandardMaterial } from 'three';
import { paintTexture } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';

/** Letters on a wall, drawn in one line on a clear ground */
export interface Lettering {
  text: string;
  color: string;
  /** Canvas font, for example bold 76px Arial */
  font: string;
}

const HEIGHT_PX = 128;
const BASELINE_PX = 92;
const MARGIN_PX = 16;
const ALPHA_LIMIT = 0.4;

/** Letters that are cut out of their ground, for faces on a wall. */
export function createLettering({ text, color, font }: Lettering, width = 1024): MeshStandardMaterial {
  const material = createPlacedSurface(
    paintTexture(width, HEIGHT_PX, (context) => {
      context.clearRect(0, 0, width, HEIGHT_PX);
      context.fillStyle = color;
      context.font = font;
      context.textAlign = 'center';
      context.fillText(text, width / 2, BASELINE_PX, width - MARGIN_PX);
    }),
  );
  material.alphaTest = ALPHA_LIMIT;
  return material;
}
