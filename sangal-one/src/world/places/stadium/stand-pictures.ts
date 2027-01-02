import type { CanvasTexture } from 'three';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { ClampToEdgeWrapping } from 'three';

const GREENS = ['#168a4b', '#138247', '#1a9152', '#118044'];

export function clamp(map: CanvasTexture): CanvasTexture {
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.anisotropy = 8;
  return map;
}

/** One seat: dark step around it */
function paintSeat(
  fill: Fill,
  [x, y]: readonly [number, number],
  [w, h]: readonly [number, number],
  color: string,
): void {
  fill(x, y, w, h, '#173c28');
  fill(x + w * 0.08, y + h * 0.08, w * 0.84, h * 0.62, color);
}

const green = (random: Random): string => GREENS[Math.floor(random() * 4)] ?? '';

/** Rows of green seats */
export const paintSeats = (random: Random): CanvasTexture => {
  const map = paintTexture(256, 256, (g, f) => {
    for (let r = 0; r < 16; r++)
      for (let c = 0; c < 16; c++) paintSeat(f, [c * 16, r * 16], [16, 16], green(random));
    addGrain(g, 8, random);
  });
  map.anisotropy = 8;
  return map;
};

/** Text rastered small: true where a seat is white */
function rasterText(text: string): (r: number, c: number) => boolean {
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 38;
  const q = canvas.getContext('2d', { willReadFrequently: true });
  if (!q) throw new Error('No canvas for the letters of the seats');
  q.fillStyle = '#fff';
  q.font = 'bold 27px Arial';
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.fillText(text, 100, 18);
  const d = q.getImageData(0, 0, 200, 38).data;
  return (r, c) => (d[(r * 200 + c) * 4 + 3] ?? 0) > 110;
}

/** Writing of white seats */
export const paintSeatLetters = (random: Random, text: string): CanvasTexture => {
  const isWhite = rasterText(text);
  return clamp(
    paintTexture(2048, 608, (_g, f) => {
      for (let r = 0; r < 38; r++)
        for (let c = 0; c < 200; c++)
          paintSeat(f, [c * 10.24, r * 16], [10.3, 16], isWhite(r, c) ? '#f1f1ea' : green(random));
    }),
  );
};

function paintSteps(g: Context, f: Fill, random: Random): void {
  f(0, 0, 128, 512, '#8b8f91');
  for (let i = 0; i < 15; i++) {
    const y = i * 34;
    f(0, y, 128, 6, '#b9bdbe');
    f(0, y + 6, 128, 13, '#85898b');
    f(0, y + 19, 128, 15, '#54585b');
  }
  f(0, 0, 2, 512, '#5d6164');
  addGrain(g, 10, random);
}

/** Underside of a stand: steps as level bands */
export const paintTiers = (random: Random): CanvasTexture =>
  paintTexture(128, 512, (g, f) => {
    paintSteps(g, f, random);
  });

/** Perforated sheet above the stand */
export const paintPerforated = (random: Random): CanvasTexture =>
  paintTexture(128, 128, (g, f) => {
    f(0, 0, 128, 128, '#a7acae');
    for (let y = 0; y < 128; y += 4) f(0, y, 128, 1, '#8f9597');
    for (let x = 0; x < 128; x += 32) f(x, 0, 2, 128, '#dfe2e2');
    f(0, 0, 128, 4, '#d5d8d8');
    f(0, 122, 128, 6, '#6b7073');
    addGrain(g, 8, random);
  });

export const paintCladding = (random: Random): CanvasTexture =>
  paintTexture(128, 128, (g, f) => {
    f(0, 0, 128, 128, '#c4c9cb');
    for (let y = 0; y < 128; y += 16) {
      f(0, y, 128, 2, '#868d90');
      f(0, y + 2, 128, 1, '#e6eaeb');
    }
    f(0, 0, 2, 128, '#9aa1a4');
    addGrain(g, 9, random);
  });

export const paintRoofing = (random: Random): CanvasTexture =>
  paintTexture(128, 128, (g, f) => {
    f(0, 0, 128, 128, '#f0f1ee');
    for (let x = 0; x < 128; x += 32) f(x, 0, 2, 128, '#c3c7c4');
    for (let y = 0; y < 128; y += 32) f(0, y, 128, 1, '#d4d7d4');
    addGrain(g, 8, random);
  });

const PANES = ['#4f86b4', '#3f76a6', '#5c95c2', '#35689a', '#477fae'];
const BRIGHT = ['#7fb0d3', '#8fbcda', '#74a6cc'];

/** Blue glass front of the north side: five floors with posts and parapets */
export const paintOffice = (random: Random): CanvasTexture => {
  const map = paintTexture(512, 512, (g, f) => {
    for (let r = 0; r < 10; r++)
      for (let k = 0; k < 12; k++) {
        const color = r % 2 ? PANES[Math.floor(random() * 5)] : BRIGHT[Math.floor(random() * 3)];
        f(k * 42.7, r * 51.2, 42.7, 51.2, color ?? '');
      }
    for (let r = 0; r < 5; r++) {
      f(0, r * 102.4 + 48, 512, 5, '#1d2f42');
      f(0, r * 102.4, 512, 6, '#21364a');
    }
    for (let k = 0; k < 12; k++) f(k * 42.7, 0, 3, 512, '#233a50');
    f(0, 0, 7, 512, '#1a2836');
    f(256, 0, 7, 512, '#1a2836');
    const l = g.createLinearGradient(0, 0, 512, 512);
    l.addColorStop(0, '#ffffff30');
    l.addColorStop(0.5, '#ffffff00');
    l.addColorStop(1, '#0a1a2a40');
    f(0, 0, 512, 512, l);
  });
  map.anisotropy = 8;
  return map;
};

export const paintGlass = (): CanvasTexture =>
  paintTexture(128, 128, (g, f) => {
    const l = g.createLinearGradient(0, 0, 0, 128);
    l.addColorStop(0, '#5f7886');
    l.addColorStop(1, '#2a383f');
    f(0, 0, 128, 128, l);
    f(0, 0, 4, 128, '#3a4146');
    f(64, 0, 3, 128, '#3a4146');
    f(0, 38, 128, 3, '#3a4146');
  });
