import { DoubleSide, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import type { LoungeContent } from '../../../content/schemas/lounge';
import { createRandomFor, type Random } from '../../../shared/random';
import { paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

const FULL_TURN = 7;
const POSTER_COLORS = [
  '#5d2f86',
  '#e9e4d8',
  '#c63a2f',
  '#1f7f6a',
  '#22262c',
  '#e3b13c',
  '#3a6fae',
  '#d77aa0',
];

/** Posters of the round column, own designs */
export function createPosters(words: readonly string[]): MeshStandardMaterial {
  const map = paintTexture(1024, 512, (context, fill) => {
    fill(0, 0, 1024, 512, '#d8d4c8');
    const random = createRandomFor(81);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 7; i++) {
        const height = j ? 118 : 250;
        const y = j ? 256 + (j - 1) * 126 : 4;
        const x = i * 146 + 4;
        fill(x, y, 138, height, POSTER_COLORS[(i * 3 + j * 5) % 8] ?? '');
        context.fillStyle = POSTER_COLORS[(i * 3 + j * 5 + 3) % 8] ?? '';
        context.beginPath();
        context.ellipse(
          x + 50 + random() * 50,
          y + height * 0.45,
          20 + random() * 34,
          20 + random() * height * 0.22,
          random() * 3,
          0,
          FULL_TURN,
        );
        context.fill();
        context.fillStyle = (i * 3 + j * 5) % 8 === 1 ? '#22262c' : '#fff8ea';
        context.font = 'bold 25px Arial';
        context.fillText(words[(i + j * 3) % 8] ?? '', x + 8, y + height - 14);
      }
  });
  return new MeshStandardMaterial({ map, roughness: 0.7 });
}

const WAVE_COLORS = ['#ff8a5a55', '#ffd9c244', '#7e1f1244', '#e8583055'];

/** Red water of the fountain */
export function createWater(random: Random): MeshStandardMaterial {
  const map = paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#c43a20');
    for (let i = 0; i < 120; i++) {
      context.strokeStyle = WAVE_COLORS[i % 4] ?? '';
      context.lineWidth = 1 + random() * 3;
      context.beginPath();
      const [x, y] = [random() * 256, random() * 256];
      context.moveTo(x, y);
      context.bezierCurveTo(x + 20, y - 9, x + 40, y + 12, x + 50 + random() * 30, y + random() * 8);
      context.stroke();
    }
  });
  return new MeshStandardMaterial({ map, roughness: 0.12, side: DoubleSide });
}

/** Bulb shape of the lamps */
export function createBulb(): SphereGeometry {
  const bulb = new SphereGeometry(0.5, 26, 18);
  const { position } = bulb.attributes;
  const point = new Vector3();
  if (!position) return bulb;
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).multiplyScalar(2);
    const { x, y, z } = point;
    let swell =
      1 + 0.07 * Math.sin(2.1 * x + 1.3 * z) + 0.06 * Math.cos(2.6 * z - y) + 0.05 * Math.sin(3 * x * y);
    if (y > 0) swell -= 0.16 * Math.exp(-((x - 0.15) ** 2 + z * z) * 7);
    position.setXYZ(i, x * swell * 0.5, y * swell * 0.37, z * swell * 0.5);
  }
  bulb.computeVertexNormals();
  return bulb;
}

/** Blue sign of the square with the name and a short text */
export function createSquareSign({ title, lines = [] }: LoungeContent['squareSign']): MeshStandardMaterial {
  return createSurface(
    paintTexture(256, 200, (context, fill) => {
      fill(0, 0, 256, 200, '#f3f1ea');
      fill(6, 6, 244, 188, '#22469a');
      context.fillStyle = '#fff';
      context.textAlign = 'center';
      context.font = 'bold 38px Arial';
      context.fillText(title, 128, 64, 226);
      context.font = '17px Arial';
      lines.forEach((text, i) => {
        context.fillText(text, 128, 98 + i * 25, 226);
      });
    }),
  );
}

const INFO_LOGO = [
  [40, 20, 16, 34],
  [44, 50, 40, 18],
  [62, 62, 24, 46],
  [38, 100, 46, 16],
  [38, 112, 16, 26],
] as const;

export function createInfoBoard({ title }: LoungeContent['infoBoard']): MeshStandardMaterial {
  return createSurface(
    paintTexture(128, 256, (context, fill) => {
      fill(0, 0, 128, 256, '#eeece6');
      context.fillStyle = '#c8302b';
      for (const [x, y, width, height] of INFO_LOGO) context.fillRect(x, y, width, height);
      context.fillStyle = '#333';
      context.font = 'bold 13px Arial';
      context.fillText(title, 16, 168);
      for (let i = 0; i < 7; i++) fill(16, 180 + i * 9, 70 + ((i * 17) % 30), 3, '#8a8a86');
    }),
  );
}

export function createBicycleBoard({
  title,
  note = '',
}: LoungeContent['bicycleBoard']): MeshStandardMaterial {
  return createSurface(
    paintTexture(128, 256, (context, fill) => {
      fill(0, 0, 128, 256, '#ecebe6');
      fill(8, 8, 112, 112, '#1f4f9c');
      context.fillStyle = '#fff';
      context.font = 'bold 96px Arial';
      context.textAlign = 'center';
      context.fillText(title, 64, 99);
      context.fillStyle = '#222';
      context.font = '19px Arial';
      context.fillText(note, 64, 184);
      context.strokeStyle = '#222';
      context.lineWidth = 3;
      for (const x of [46, 82]) {
        context.beginPath();
        context.arc(x, 146, 11, 0, FULL_TURN);
        context.stroke();
      }
      context.beginPath();
      context.moveTo(46, 146);
      context.lineTo(58, 130);
      context.lineTo(76, 130);
      context.lineTo(82, 146);
      context.moveTo(58, 130);
      context.lineTo(66, 146);
      context.lineTo(76, 130);
      context.stroke();
    }),
  );
}
