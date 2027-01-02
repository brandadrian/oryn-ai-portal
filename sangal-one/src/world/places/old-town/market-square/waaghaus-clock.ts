import type { MeshStandardMaterial } from 'three';
import type { Context, Fill } from '../../../rendering/canvas-texture';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';

const CORNERS = [
  [70, 70],
  [442, 70],
  [70, 442],
  [442, 442],
] as const;
const HOURS = 'XII I II III IV V VI VII VIII IX X XI'.split(' ');
const HANDS = [
  [0.95, 196, 13],
  [2.45, 140, 18],
] as const;

/** Three leaves that fan out into the corner. Mirrored shapes only: turned hooks would look like a swastika. */
function paintCorners(context: Context): void {
  context.fillStyle = '#ecd6b4';
  for (const [x, y] of CORNERS) {
    const outwards = Math.atan2(y - 256, x - 256);
    for (const spread of [-0.9, 0, 0.9]) {
      const angle = outwards + spread;
      context.beginPath();
      context.ellipse(x + 14 * Math.cos(angle), y + 14 * Math.sin(angle), 17, 7, angle, 0, 7);
      context.fill();
    }
  }
}

function paintDisc(context: Context, radius: number, color: string): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(256, 256, radius, 0, 7);
  context.fill();
}

function paintHoursAndHands(context: Context, fill: Fill): void {
  context.fillStyle = '#e6d49a';
  context.font = 'bold 50px Georgia';
  context.textAlign = 'center';
  context.translate(256, 256);
  for (const hour of HOURS) {
    context.fillText(hour, 0, -170, 54);
    context.rotate(Math.PI / 6);
  }
  for (let i = 0; i < 16; i++) {
    context.rotate(Math.PI / 8);
    context.beginPath();
    context.moveTo(-12, -40);
    context.lineTo(0, i % 2 ? -72 : -98);
    context.lineTo(12, -40);
    context.fill();
  }
  for (const [angle, length, width] of HANDS) {
    context.save();
    context.rotate(angle);
    fill(-width / 2, -length, width, length + 46, '#f0dfa6');
    context.restore();
  }
}

/** Green and red clock of the Waaghaus with a moon ring */
export const createWaaghausClock = (): MeshStandardMaterial =>
  createPlacedSurface(
    paintTexture(512, 512, (context, fill) => {
      fill(0, 0, 512, 512, '#17493c');
      fill(20, 20, 472, 472, '#a8302e');
      paintCorners(context);
      paintDisc(context, 232, '#d9c58a');
      paintDisc(context, 224, '#163f36');
      paintDisc(context, 150, '#d9c58a');
      paintDisc(context, 144, '#163f36');
      paintHoursAndHands(context, fill);
    }),
  );
