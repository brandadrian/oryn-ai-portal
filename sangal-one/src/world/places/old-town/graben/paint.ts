import type { MeshStandardMaterial } from 'three';
import type { Random } from '../../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../../rendering/canvas-texture';
import { createSurface } from '../../../rendering/materials';

const onGround = (material: MeshStandardMaterial, offset: number): MeshStandardMaterial => {
  material.userData.ground = true;
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = offset;
  return material;
};

/** Flat surface of one colour that lies on the ground */
export const groundColor = (color: number, offset: number): MeshStandardMaterial =>
  onGround(createSurface(null, color), offset);

export const groundPicture = (
  [width, height]: readonly [number, number],
  paint: (context: Context, fill: Fill) => void,
  offset: number,
): MeshStandardMaterial => onGround(createSurface(paintTexture(width, height, paint)), offset);

const rgb = (red: number, green: number, blue: number): string =>
  `rgb(${String(red | 0)},${String(green | 0)},${String(blue | 0)})`;

/** Stone slabs of the Seeger terrace */
export const paintSlabs = (random: Random): MeshStandardMaterial =>
  groundPicture(
    [256, 256],
    (context, fill) => {
      fill(0, 0, 256, 256, '#8f8a80');
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const light = 176 + random() * 18;
          fill(x * 64 + 1, y * 64 + 1, 62, 62, rgb(light, light - 5, light - 14));
        }
      addGrain(context, 16, random);
    },
    -4,
  );

/** Wooden deck of the café */
export const paintDeck = (random: Random): MeshStandardMaterial =>
  groundPicture(
    [256, 256],
    (context, fill) => {
      fill(0, 0, 256, 256, '#4a3f38');
      for (let i = 0; i < 8; i++) {
        const light = 92 + random() * 26;
        fill(i * 32 + 1, 0, 29, 256, rgb(light + 12, light, light - 9));
        for (let line = 0; line < 5; line++) fill(i * 32 + 2 + random() * 26, 0, 1, 256, '#00000018');
      }
      addGrain(context, 18, random);
    },
    -4,
  );

export const paintAsphalt = (random: Random): MeshStandardMaterial =>
  groundPicture(
    [512, 512],
    (context, fill) => {
      fill(0, 0, 512, 512, '#8a8781');
      addGrain(context, 34, random);
      context.strokeStyle = '#5f5c5866';
      context.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        context.beginPath();
        let x = random() * 512;
        let y = random() * 512;
        context.moveTo(x, y);
        for (let line = 0; line < 7; line++)
          context.lineTo((x += random() * 70 - 25), (y += random() * 60 - 15));
        context.stroke();
      }
      fill(60, 300, 120, 84, '#7c797455');
      fill(330, 80, 90, 130, '#98959055');
    },
    -2.3,
  );

/** The word BUS on the lane */
export const paintBusWord = (): MeshStandardMaterial => {
  const material = groundPicture(
    [256, 128],
    (context) => {
      context.clearRect(0, 0, 256, 128);
      context.fillStyle = '#e3b62e';
      context.font = 'bold 120px Arial';
      context.textAlign = 'center';
      context.fillText('BUS', 128, 108, 250);
    },
    -8,
  );
  material.alphaTest = 0.4;
  return material;
};
