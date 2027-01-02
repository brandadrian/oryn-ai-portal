import { DoubleSide, MeshStandardMaterial, type Material } from 'three';
import type { Random } from '../../../shared/random';
import { paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

export interface StationMaterials {
  glass: Material;
  frost: Material;
  dash: Material;
  kiosk: Material;
  louver: Material;
}

const GOODS = ['#c8563c', '#e2c66a', '#5b8f6a', '#d9d6cb', '#4a6f9c', '#8a5a3c', '#e8e4da', '#b23a55'];

function paintShelves(random: Random, fill: Fill): void {
  for (let y = 0; y < 5; y++) {
    const atY = 20 + y * 44;
    fill(0, atY + 32, 512, 4, '#c9c2b0');
    for (let x = 4; x < 508;) {
      const deep = 6 + random() * 12;
      const rise = 12 + random() * 19;
      fill(x, atY + 32 - rise, deep, rise, GOODS[(random() * 8) | 0] ?? '');
      x += deep + 2;
    }
  }
}

function paintCutlery(base: Context): void {
  for (const atX of [300, 370, 440]) {
    base.beginPath();
    base.moveTo(atX, 236);
    base.lineTo(atX, 190);
    base.moveTo(atX + 12, 236);
    base.lineTo(atX + 12, 176);
    base.moveTo(atX - 6, 214);
    base.quadraticCurveTo(atX + 6, 250, atX + 26, 214);
    base.stroke();
  }
  base.beginPath();
  base.arc(110, 160, 18, 0, 7);
  base.stroke();
  base.font = 'bold 26px Arial';
  base.fillText('?', 102, 169);
}

/** White drawings on the window of the kiosk */
function paintWindowArt(base2: Context, fill: Fill, [first, second]: readonly [string, string]): void {
  base2.strokeStyle = '#fff';
  base2.fillStyle = '#fff';
  base2.lineWidth = 4;
  base2.lineCap = 'round';
  base2.beginPath();
  base2.arc(150, 70, 26, Math.PI, 0);
  base2.quadraticCurveTo(150, 52, 124, 70);
  base2.stroke();
  base2.strokeRect(390, 60, 44, 50);
  fill(398, 68, 28, 14, '#fff');
  base2.beginPath();
  base2.arc(330, 136, 20, 0, Math.PI);
  base2.lineTo(350, 136);
  base2.stroke();
  base2.font = 'bold 24px Arial';
  base2.fillText(first, 376, 148);
  base2.font = 'bold 20px Arial';
  base2.save();
  base2.translate(330, 112);
  base2.rotate(-0.8);
  base2.fillText(second, 0, 0);
  base2.restore();
  paintCutlery(base2);
}

const paintKiosk = (random: Random, words: readonly [string, string]) =>
  paintTexture(512, 256, (base3, floor) => {
    floor(0, 0, 512, 256, '#3b3d3a');
    paintShelves(random, floor);
    floor(0, 0, 512, 256, '#1a252a66');
    floor(0, 120, 150, 136, '#a9cdd088');
    paintWindowArt(base3, floor, words);
  });

const paintLouverGrey = () =>
  paintTexture(128, 64, (base4, floor2) => {
    for (let i = 0; i < 8; i++) {
      const length = base4.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
      length.addColorStop(0, '#5f666c');
      length.addColorStop(0.25, '#c3c9cd');
      length.addColorStop(0.8, '#aab1b6');
      length.addColorStop(1, '#4b5156');
      floor2(i * 16, 0, 16, 64, length);
    }
  });

const paintDash = () =>
  paintTexture(256, 16, (base5, floor3) => {
    base5.clearRect(0, 0, 256, 16);
    for (let i = 0; i < 16; i++) floor3(i * 16, 0, 9, 16, '#f4f4f0');
  });

export function createStationMaterials(random: Random, words: readonly [string, string]): StationMaterials {
  const glass = new MeshStandardMaterial({
    color: 0x2b3338,
    roughness: 0.12,
    transparent: true,
    opacity: 0.5,
    side: DoubleSide,
    depthWrite: false,
  });
  const frost = new MeshStandardMaterial({ color: 0xa9c6c8, roughness: 0.3, side: DoubleSide });
  const dash = Object.assign(createSurface(paintDash()), { transparent: true });
  return {
    glass,
    frost,
    dash,
    kiosk: createSurface(paintKiosk(random, words)),
    louver: createSurface(paintLouverGrey()),
  };
}
