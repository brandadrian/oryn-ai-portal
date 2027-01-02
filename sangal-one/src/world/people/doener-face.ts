import type { BufferGeometry, MeshStandardMaterial } from 'three';
import { paintTexture, type Context, type Fill } from '../rendering/canvas-texture';
import { createSurface } from '../rendering/materials';
import { showPictureFromFront } from './pipo-face';

const SKIN = '#dba888';
const DARK = '#3a261a';

function paintGlow(
  pen: Context,
  fill: Fill,
  [x, y, radius]: readonly [number, number, number],
  tint: string,
): void {
  const glow = pen.createRadialGradient(x, y, 1, x, y, radius);
  glow.addColorStop(0, tint);
  glow.addColorStop(1, tint.slice(0, 7) + '00');
  fill(x - radius, y - radius, radius * 2, radius * 2, glow);
}

function curve(pen: Context, points: readonly number[], width: number, color: string): void {
  const [fromX = 0, fromY = 0, overX = 0, overY = 0, toX = 0, toY = 0] = points;
  pen.lineWidth = width;
  pen.strokeStyle = color;
  pen.beginPath();
  pen.moveTo(fromX, fromY);
  pen.quadraticCurveTo(overX, overY, toX, toY);
  pen.stroke();
}

function paintSkin(pen: Context, fill: Fill): void {
  fill(0, 0, 256, 256, SKIN);
  for (const side of [-1, 1]) {
    paintGlow(pen, fill, [128 + side * 58, 150, 36], '#cf7d62a0');
    paintGlow(pen, fill, [128 + side * 40, 100, 32], '#a8745870');
  }
  // Shadow of a shaved beard
  for (const [x, y, radius] of [
    [80, 205, 46],
    [176, 205, 46],
    [128, 226, 52],
  ] as const)
    paintGlow(pen, fill, [x, y, radius], '#9c755f80');
}

/** Eyes narrowed by laughing, with lines beside them */
function paintEye(pen: Context, side: number): void {
  const middle = 128 + side * 41;
  pen.fillStyle = '#fbf6ef';
  pen.beginPath();
  pen.moveTo(middle - 19, 108);
  pen.quadraticCurveTo(middle, 88, middle + 19, 108);
  pen.quadraticCurveTo(middle, 112, middle - 19, 108);
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = '#4a2d1a';
  pen.beginPath();
  pen.arc(middle, 102, 9, 0, 7);
  pen.fill();
  pen.fillStyle = '#ffffff';
  pen.fillRect(middle + 2, 97, 4, 4);
  pen.restore();
  curve(pen, [middle - 20, 109, middle, 86, middle + 20, 109], 4.5, DARK);
  curve(pen, [middle - 17, 115, middle, 121, middle + 17, 115], 2.5, '#b07a5e');
  curve(pen, [middle - 25, 82, middle + side * 2, 62, middle + 25, 80], 8.5, DARK);
  for (const lift of [0, 9])
    curve(
      pen,
      [
        middle + side * 25,
        104 + lift,
        middle + side * 31,
        103 + lift * 1.3,
        middle + side * 35,
        99 + lift * 1.7,
      ],
      2,
      '#b07a5e',
    );
}

function paintNose(pen: Context, fill: Fill): void {
  paintGlow(pen, fill, [128, 128, 20], '#ecc0a2c0');
  curve(pen, [114, 146, 128, 156, 142, 146], 4, '#b07556');
  curve(pen, [119, 104, 115, 128, 112, 140], 2, '#c48e70');
}

/** Broad smile with teeth */
function paintSmile(pen: Context, fill: Fill): void {
  pen.fillStyle = '#6d2420';
  pen.beginPath();
  pen.moveTo(86, 173);
  pen.quadraticCurveTo(128, 184, 170, 173);
  pen.quadraticCurveTo(158, 210, 128, 211);
  pen.quadraticCurveTo(98, 210, 86, 173);
  pen.fill();
  pen.save();
  pen.clip();
  fill(80, 168, 96, 25, '#fffdf6');
  pen.restore();
  curve(pen, [86, 173, 128, 184, 170, 173], 4, '#a85f4c');
  curve(pen, [99, 203, 128, 219, 157, 203], 4, '#bd7561');
  for (const side of [-1, 1])
    curve(pen, [128 + side * 27, 148, 128 + side * 54, 158, 128 + side * 54, 184], 3, '#b07a5e');
}

const paintFace = () =>
  paintTexture(256, 256, (pen, fill) => {
    pen.lineCap = 'round';
    paintSkin(pen, fill);
    for (const side of [-1, 1]) paintEye(pen, side);
    paintNose(pen, fill);
    paintSmile(pen, fill);
  });

/** A painted laughing face that belongs to nobody. Its picture is only in memory between `paint` and `release`. */
export class LaughingFace {
  readonly parts: [BufferGeometry, MeshStandardMaterial];

  /** `shape` is the plain face that all figures share. */
  constructor(shape: BufferGeometry) {
    this.parts = [showPictureFromFront(shape), createSurface(null)];
  }

  paint(): void {
    const [, material] = this.parts;
    material.map ??= paintFace();
    material.needsUpdate = true;
  }

  release(): void {
    const [, material] = this.parts;
    material.map?.dispose();
    material.map = null;
  }
}
