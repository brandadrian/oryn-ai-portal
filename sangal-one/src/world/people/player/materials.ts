import { DoubleSide, MeshStandardMaterial } from 'three';
import { paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';

export interface FigureMaterials {
  /** Takes its colours from the corners. */
  plain: MeshStandardMaterial;
  shiny: MeshStandardMaterial;
  /** The cloth of the traditional edelweiss shirt. */
  edelweiss: MeshStandardMaterial;
}

const CLOTH_SIZE = 256;
const CLOTH_REPEAT = 3;
const PETALS = 7;
const FLOWERS = [
  [32, 40],
  [96, 104],
  [160, 40],
  [224, 104],
  [32, 168],
  [96, 232],
  [160, 168],
  [224, 232],
] as const;
/** Canvas angles beyond a full turn draw a closed circle. */
const FULL_CIRCLE = 7;

export function createFigureMaterials(): FigureMaterials {
  const edelweiss = paintTexture(CLOTH_SIZE, CLOTH_SIZE, paintEdelweissCloth);
  edelweiss.repeat.set(CLOTH_REPEAT, CLOTH_REPEAT);
  return {
    plain: new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: DoubleSide }),
    shiny: new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.25,
      metalness: 0.55,
      side: DoubleSide,
    }),
    edelweiss: new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide, map: edelweiss }),
  };
}

/** Blue cloth with fine stripes and flowers. */
function paintEdelweissCloth(context: Context, fill: Fill): void {
  fill(0, 0, CLOTH_SIZE, CLOTH_SIZE, '#3f6fa8');
  for (let i = 0; i < 16; i++) fill(i * 16, 0, 2, CLOTH_SIZE, '#6d97c6');
  for (const [x, y] of FLOWERS) {
    paintFlower(context, x, y);
    fill(x + 20, y - 26, 5, 5, '#c8342f');
  }
}

function paintFlower(context: Context, x: number, y: number): void {
  context.fillStyle = '#fff';
  for (let i = 0; i < PETALS; i++) {
    context.save();
    context.translate(x, y);
    context.rotate((i * Math.PI * 2) / PETALS);
    context.beginPath();
    context.ellipse(0, -10, 4.2, 10, 0, 0, FULL_CIRCLE);
    context.fill();
    context.restore();
  }
  context.fillStyle = '#e9c33c';
  context.beginPath();
  context.arc(x, y, 5, 0, FULL_CIRCLE);
  context.fill();
  context.strokeStyle = '#4f8a4b';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x, y + 18);
  context.lineTo(x + 3, y + 30);
  context.stroke();
}
