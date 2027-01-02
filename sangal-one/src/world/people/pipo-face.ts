import type { BufferGeometry, Material } from 'three';
import type { Context, Fill } from '../rendering/canvas-texture';
import { paintTexture } from '../rendering/canvas-texture';
import { createSurface } from '../rendering/materials';

/** Red cheeks, nose and eyebrows. */
function paintSkin(pen: Context, fill: Fill) {
  fill(0, 0, 256, 256, '#e6b08a');
  const spot = (x: number, y: number, radius: number, tint: string) => {
    const glow = pen.createRadialGradient(x, y, 1, x, y, radius);
    glow.addColorStop(0, tint);
    glow.addColorStop(1, tint.slice(0, 7) + '00');
    fill(x - radius, y - radius, radius * 2, radius * 2, glow);
  };
  spot(62, 158, 40, '#d9735fb0');
  spot(194, 158, 40, '#d9735fb0');
  spot(128, 128, 26, '#f2c6a2c0');
  spot(128, 150, 20, '#c9835fa0');
  pen.lineCap = 'round';
  pen.strokeStyle = '#8a5a3c';
  pen.lineWidth = 9;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(128 + side * 26, 70);
    pen.quadraticCurveTo(128 + side * 48, 54, 128 + side * 72, 70);
    pen.stroke();
  }
}

/** A broad smile with teeth and laughter lines around it. */
function paintSmile(pen: Context, fill: Fill) {
  pen.fillStyle = '#7c1f22';
  pen.beginPath();
  pen.moveTo(80, 172);
  pen.quadraticCurveTo(128, 186, 176, 172);
  pen.quadraticCurveTo(166, 222, 128, 224);
  pen.quadraticCurveTo(90, 222, 80, 172);
  pen.fill();
  pen.save();
  pen.clip();
  fill(70, 160, 116, 32, '#fffdf6');
  pen.fillStyle = '#d4666a';
  pen.beginPath();
  pen.ellipse(128, 222, 26, 15, 0, 0, 7);
  pen.fill();
  pen.restore();
  pen.strokeStyle = '#b4674f';
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(80, 172);
  pen.quadraticCurveTo(128, 186, 176, 172);
  pen.stroke();
  pen.lineWidth = 5;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(128 + side * 50, 162);
    pen.quadraticCurveTo(128 + side * 62, 172, 128 + side * 56, 186);
    pen.stroke();
  }
}

/** A copy of the face with its picture laid on from the front. */
export function showPictureFromFront(shape: BufferGeometry): BufferGeometry {
  const geometry = shape.clone();
  const { uv, position } = geometry.attributes;
  if (uv && position)
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + position.getX(i) * 0.94, 0.5 + position.getY(i) * 0.98);
  return geometry;
}

/** A painted face that belongs to nobody. `shape` is the plain face that all figures share. */
export function createPipoFace(shape: BufferGeometry): [BufferGeometry, Material] {
  const picture = paintTexture(256, 256, (pen, fill) => {
    paintSkin(pen, fill);
    paintSmile(pen, fill);
  });
  return [showPictureFromFront(shape), createSurface(picture)];
}
