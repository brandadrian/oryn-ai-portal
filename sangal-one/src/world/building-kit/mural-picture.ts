import type { MeshStandardMaterial } from 'three';
import type { Random } from '../../shared/random';
import { paintTexture, type Context } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';

const WIDTH_PX = 512;
const HEIGHT_PX = 1024;
const SKY = ['#d98f6a', '#7fa9b5', '#6f9fb8', '#8fb0a0', '#c7ad74'];
const HILLS = ['#c98f55aa', '#7f9f6aaa', '#5f86a8aa', '#b5796aaa', '#6fa08caa'];
const RIBBONS = ['#3f72b0cc', '#6f8fd0cc', '#2f5f96cc'];
const LEAVES = ['#e0a24acc', '#d5694acc', '#4f8a5ecc', '#e8d9a6cc'] as const;
const LEAF_COUNT = 46;

/** Painting over a whole house front with own shapes: hills, sun, leaves and blue ribbons. */
export function createMural(random: Random): MeshStandardMaterial {
  return createPlacedSurface(
    paintTexture(WIDTH_PX, HEIGHT_PX, (context) => {
      paintSky(context);
      HILLS.forEach((color, index) => {
        paintHill(context, color, index);
      });
      context.lineWidth = 34;
      RIBBONS.forEach((color, index) => {
        paintRibbon(context, color, index);
      });
      for (let i = 0; i < LEAF_COUNT; i++) paintLeaf(context, LEAVES[i % LEAVES.length] ?? LEAVES[0], random);
    }),
  );
}

function paintSky(context: Context): void {
  const gradient = context.createLinearGradient(0, 0, 0, HEIGHT_PX);
  SKY.forEach((color, index) => {
    gradient.addColorStop(index / (SKY.length - 1), color);
  });
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH_PX, HEIGHT_PX);
  context.fillStyle = '#f0b25a';
  context.beginPath();
  context.arc(410, 300, 46, 0, 7);
  context.fill();
}

function paintHill(context: Context, color: string, index: number): void {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, 420 + index * 120);
  for (let x = 0; x <= WIDTH_PX; x += 32)
    context.lineTo(x, 400 + index * 120 + 46 * Math.sin(x / 70 + index * 1.9));
  context.lineTo(WIDTH_PX, HEIGHT_PX);
  context.lineTo(0, HEIGHT_PX);
  context.fill();
}

function paintRibbon(context: Context, color: string, index: number): void {
  context.strokeStyle = color;
  context.beginPath();
  context.moveTo(216 + index * 34, 90);
  context.bezierCurveTo(190 + index * 40, 380, 300 - index * 20, 560, 236 + index * 30, 930);
  context.stroke();
}

function paintLeaf(context: Context, color: string, random: Random): void {
  const x = random() * WIDTH_PX;
  const y = 440 + random() * 560;
  const width = 6 + random() * 11;
  const height = 14 + random() * 12;
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, width, height, random() * 3, 0, 7);
  context.fill();
}
