import type { MeshStandardMaterial } from 'three';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

export interface ChurchMaterials {
  darkGlass: MeshStandardMaterial;
  dial: MeshStandardMaterial;
  louver: MeshStandardMaterial;
  rubble: MeshStandardMaterial;
  stained: MeshStandardMaterial;
}

const LEAD = ['#6f8f9c55', '#35525f88', '#9fb6bb44', '#0c1519aa'];

const paintDarkGlass = (random: Random) =>
  paintTexture(256, 256, (base, floor) => {
    floor(0, 0, 256, 256, '#1b2a33');
    for (let i = 0; i < 420; i++) {
      base.strokeStyle = LEAD[i % 4] ?? '';
      base.lineWidth = 1.5;
      const atX = random() * 256;
      const atY = random() * 256;
      base.beginPath();
      base.moveTo(atX, atY);
      base.lineTo(atX + random() * 22 - 11, atY + random() * 22 - 11);
      base.stroke();
    }
    base.strokeStyle = '#0d1215';
    base.lineWidth = 6;
    for (let i = 1; i < 6; i++) {
      floor(i * 43 - 2, 0, 4.5, 256, '#11181b');
      floor(0, i * 43 - 2, 256, 4.5, '#11181b');
    }
  });

function paintHands(base2: Context): void {
  base2.rotate(0.85);
  base2.fillRect(-4, -108, 8, 120);
  base2.rotate(3);
  base2.fillRect(-5, -72, 10, 84);
}

const paintDial = () =>
  paintTexture(256, 256, (base3) => {
    base3.translate(128, 128);
    base3.fillStyle = '#4a4a33';
    base3.beginPath();
    base3.arc(0, 0, 127, 0, 7);
    base3.fill();
    base3.strokeStyle = '#b59a4e';
    base3.lineWidth = 5;
    for (const radius of [122, 78]) {
      base3.beginPath();
      base3.arc(0, 0, radius, 0, 7);
      base3.stroke();
    }
    base3.fillStyle = '#d3b65e';
    for (let i = 0; i < 12; i++) {
      base3.rotate(Math.PI / 6);
      for (let step = -(i % 3); step <= i % 3; step++) base3.fillRect(step * 8 - 2.5, -117, 5, 34);
    }
    paintHands(base3);
  });

const paintLouver = () =>
  paintTexture(64, 128, (_g, floor2) => {
    floor2(0, 0, 64, 128, '#14130f');
    for (let y = 0; y < 128; y += 9) {
      floor2(0, y, 64, 4.5, '#4a4438');
      floor2(0, y + 4.5, 64, 1.5, '#23201a');
    }
  });

const paintRubble = (random: Random) =>
  paintTexture(256, 256, (base4, floor3) => {
    floor3(0, 0, 256, 256, '#48443c');
    for (let y = 0; y < 11; y++)
      for (let x = -18; x < 256;) {
        const deep = 26 + random() * 38;
        const value = (118 + random() * 56) | 0;
        floor3(x, y * 23.3 + 1.5, deep - 2.5, 20.5, `rgb(${value},${value - 5},${value - 16})`);
        x += deep;
      }
    addGrain(base4, 34, random);
  });

const paintStained = (random: Random) =>
  paintTexture(512, 128, (base5, floor4) => {
    floor4(0, 0, 512, 128, '#b3ab9f');
    for (let i = 0; i < 70; i++)
      floor4(
        random() * 512,
        0,
        4 + random() * 22,
        20 + random() * 90,
        random() < 0.6 ? '#3f423838' : '#d5cfc322',
      );
    floor4(0, 104, 512, 24, '#4b4f4133');
    addGrain(base5, 34, random);
  });

export const createChurchMaterials = (random: Random): ChurchMaterials => ({
  darkGlass: createSurface(paintDarkGlass(random)),
  dial: createSurface(paintDial()),
  louver: createSurface(paintLouver()),
  rubble: createSurface(paintRubble(random)),
  stained: createSurface(paintStained(random)),
});
