import { DoubleSide, MeshStandardMaterial } from 'three';
import { paintTexture, type Context } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

const FULL_TURN = 7;

/** Lines on a clear ground, lying a little above the floor */
export function createDrawing(
  width: number,
  height: number,
  draw: (context: Context) => void,
): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map: paintTexture(width, height, (context) => {
      context.clearRect(0, 0, width, height);
      context.lineCap = context.lineJoin = 'round';
      draw(context);
    }),
    transparent: true,
    roughness: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -12,
    polygonOffsetUnits: -12,
    depthWrite: false,
    side: DoubleSide,
  });
}

function circle(context: Context, x: number, y: number, radius: number): void {
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_TURN);
  context.stroke();
}

function line(context: Context, points: readonly number[]): void {
  context.beginPath();
  for (let i = 0; i < points.length; i += 2) context.lineTo(points[i] ?? 0, points[i + 1] ?? 0);
  context.stroke();
}

function drawCar(context: Context): void {
  circle(context, 28, 72, 14);
  circle(context, 92, 72, 14);
  line(context, [10, 72, 6, 50, 24, 42, 40, 20, 78, 18, 96, 42, 116, 50, 118, 70, 108, 72]);
  line(context, [44, 72, 76, 72]);
}

function drawBicycle(context: Context): void {
  circle(context, 24, 66, 24);
  circle(context, 98, 66, 24);
  line(context, [24, 66, 48, 28, 86, 28, 98, 66]);
  line(context, [48, 28, 62, 66, 86, 28]);
  line(context, [62, 66, 24, 66]);
  line(context, [40, 16, 54, 16]);
  line(context, [86, 28, 82, 10, 98, 8]);
}

function drawScooter(context: Context): void {
  line(
    context,
    [
      20, 10, 30, 12, 34, 24, 12, 62, 14, 74, 110, 74, 106, 40, 96, 26, 70, 26, 70, 46, 58, 58, 44, 56, 34,
      36,
    ],
  );
  circle(context, 32, 80, 12);
  circle(context, 92, 80, 12);
}

/** Painted signs: bicycles and scooters white, cars yellow */
export function createMarking(color: string, isCar: boolean): MeshStandardMaterial {
  return createDrawing(512, 512, (context) => {
    context.strokeStyle = color;
    context.lineWidth = 8;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        context.save();
        context.translate(12 + i * 126, 24 + j * 124);
        context.scale(0.84, 0.84);
        if (isCar) drawCar(context);
        else if ((i + j) % 2) drawBicycle(context);
        else drawScooter(context);
        context.restore();
      }
  });
}

/** Flat colour that lies on the floor */
export function createFloorColor(color: number): MeshStandardMaterial {
  const material = createSurface(null, color);
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = -12;
  return material;
}

/** Red letters of the bank, lying or upright */
export class BankLetters {
  readonly #known = new Map<string, MeshStandardMaterial>();

  get(text: string, isUpright = false): MeshStandardMaterial {
    const key = text + String(isUpright);
    let material = this.#known.get(key);
    if (!material) {
      material = createDrawing(isUpright ? 80 : 640, isUpright ? 640 : 80, (context) => {
        context.fillStyle = '#d8281f';
        context.font = 'bold 74px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        if (isUpright) {
          context.translate(40, 320);
          context.rotate(-Math.PI / 2);
        } else context.translate(320, 40);
        context.fillText(text, 0, 4, 620);
      });
      this.#known.set(key, material);
    }
    return material;
  }
}
