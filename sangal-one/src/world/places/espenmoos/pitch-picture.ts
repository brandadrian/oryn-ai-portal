import type { MeshStandardMaterial } from 'three';
import type { PitchContent } from '../../../content/schemas/espenmoos';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

const CHALK = '#f4f6ef';

interface Size {
  width: number;
  height: number;
  /** Pixels per metre */
  scale: number;
}

function paintSpots(
  context: Context,
  fill: Fill,
  color: string,
  { width, height, scale }: Size,
  random: Random,
): void {
  for (let i = 0; i < 260; i++) {
    const radius = (1 + random() * 5) * scale;
    const x = random() * width;
    const y = random() * height;
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, '#00000000');
    fill(x - radius, y - radius, 2 * radius, 2 * radius, glow);
  }
}

const arc = (
  context: Context,
  [x, y]: readonly [number, number],
  radius: number,
  from: number,
  to: number,
): void => {
  context.beginPath();
  context.arc(x, y, radius, from, to);
  context.stroke();
};

/** Penalty area, goal area, the arc before it and the corners of one half */
function paintHalf(context: Context, { width, height }: PitchContent, isRight: boolean): void {
  const mirrored = (x: number): number => (isRight ? width - x : x);
  for (const [deep, wide] of [
    [16.5, 40.3],
    [5.5, 18.3],
  ] as const)
    context.strokeRect(isRight ? width - deep : 0, height / 2 - wide / 2, deep, wide);
  context.beginPath();
  context.rect(isRight ? 0 : 16.5, 0, width - 16.5, height);
  context.save();
  context.clip();
  arc(context, [mirrored(11), height / 2], 9.15, 0, 7);
  context.restore();
  for (const y of [0, height]) arc(context, [mirrored(0), y], 1, 0, 7);
}

/** All lines, measures in metres */
function paintLines(context: Context, pitch: PitchContent): void {
  const { width, height } = pitch;
  context.strokeStyle = CHALK;
  context.lineWidth = 0.13;
  context.strokeRect(0, 0, width, height);
  context.strokeRect(0, 0, width / 2, height);
  arc(context, [width / 2, height / 2], 9.15, 0, 7);
  for (const isRight of [false, true]) paintHalf(context, pitch, isRight);
  context.fillStyle = CHALK;
  for (const x of [11, width / 2, width - 11]) {
    context.beginPath();
    context.arc(x, height / 2, 0.2, 0, 7);
    context.fill();
  }
}

/** The pitch as one picture: stripes, spots of real grass and all lines */
export function createPitchSurface(
  pitch: PitchContent,
  random: Random,
  isLarge: boolean,
): MeshStandardMaterial {
  const { width, height, border, colors } = pitch;
  const pixels = isLarge ? 2048 : 1024;
  const scale = pixels / (width + 2 * border);
  const rows = Math.round((height + 2 * border) * scale);
  const [ground = '', stripe = '', spot] = colors;
  const material = createSurface(
    paintTexture(pixels, rows, (context, fill) => {
      fill(0, 0, pixels, rows, ground);
      for (let i = 0; i < 18; i += 2)
        fill(border * scale + (i * width * scale) / 18, 0, (width * scale) / 18 + 1, rows, stripe);
      if (spot) paintSpots(context, fill, spot, { width: pixels, height: rows, scale }, random);
      addGrain(context, 22, random);
      context.translate(border * scale, border * scale);
      context.scale(scale, scale);
      paintLines(context, pitch);
    }),
  );
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = -6;
  material.roughness = 0.95;
  return material;
}
