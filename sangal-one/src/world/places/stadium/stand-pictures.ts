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
  [deep, rise]: readonly [number, number],
  color: string,
): void {
  fill(x, y, deep, rise, '#173c28');
  fill(x + deep * 0.08, y + rise * 0.08, deep * 0.84, rise * 0.62, color);
}

const green = (random: Random): string => GREENS[Math.floor(random() * 4)] ?? '';

/** Rows of green seats */
export const paintSeats = (random: Random): CanvasTexture => {
  const map = paintTexture(256, 256, (base, floor) => {
    for (let radius = 0; radius < 16; radius++)
      for (let third = 0; third < 16; third++)
        paintSeat(floor, [third * 16, radius * 16], [16, 16], green(random));
    addGrain(base, 8, random);
  });
  map.anisotropy = 8;
  return map;
};

/** Text rastered small: true where a seat is white */
function rasterText(text: string): (r: number, c: number) => boolean {
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 38;
  const item = canvas.getContext('2d', { willReadFrequently: true });
  if (!item) throw new Error('No canvas for the letters of the seats');
  item.fillStyle = '#fff';
  item.font = 'bold 27px Arial';
  item.textAlign = 'center';
  item.textBaseline = 'middle';
  item.fillText(text, 100, 18);
  const fourth = item.getImageData(0, 0, 200, 38).data;
  return (radius2, third2) => (fourth[(radius2 * 200 + third2) * 4 + 3] ?? 0) > 110;
}

/** Writing of white seats */
export const paintSeatLetters = (random: Random, text: string): CanvasTexture => {
  const isWhite = rasterText(text);
  return clamp(
    paintTexture(2048, 608, (_g, floor2) => {
      for (let radius3 = 0; radius3 < 38; radius3++)
        for (let third3 = 0; third3 < 200; third3++)
          paintSeat(
            floor2,
            [third3 * 10.24, radius3 * 16],
            [10.3, 16],
            isWhite(radius3, third3) ? '#f1f1ea' : green(random),
          );
    }),
  );
};

function paintSteps(base2: Context, floor3: Fill, random: Random): void {
  floor3(0, 0, 128, 512, '#8b8f91');
  for (let i = 0; i < 15; i++) {
    const y = i * 34;
    floor3(0, y, 128, 6, '#b9bdbe');
    floor3(0, y + 6, 128, 13, '#85898b');
    floor3(0, y + 19, 128, 15, '#54585b');
  }
  floor3(0, 0, 2, 512, '#5d6164');
  addGrain(base2, 10, random);
}

/** Underside of a stand: steps as level bands */
export const paintTiers = (random: Random): CanvasTexture =>
  paintTexture(128, 512, (base3, floor4) => {
    paintSteps(base3, floor4, random);
  });

/** Perforated sheet above the stand */
export const paintPerforated = (random: Random): CanvasTexture =>
  paintTexture(128, 128, (base4, floor5) => {
    floor5(0, 0, 128, 128, '#a7acae');
    for (let y = 0; y < 128; y += 4) floor5(0, y, 128, 1, '#8f9597');
    for (let x = 0; x < 128; x += 32) floor5(x, 0, 2, 128, '#dfe2e2');
    floor5(0, 0, 128, 4, '#d5d8d8');
    floor5(0, 122, 128, 6, '#6b7073');
    addGrain(base4, 8, random);
  });

export const paintCladding = (random: Random): CanvasTexture =>
  paintTexture(128, 128, (base5, floor6) => {
    floor6(0, 0, 128, 128, '#c4c9cb');
    for (let y = 0; y < 128; y += 16) {
      floor6(0, y, 128, 2, '#868d90');
      floor6(0, y + 2, 128, 1, '#e6eaeb');
    }
    floor6(0, 0, 2, 128, '#9aa1a4');
    addGrain(base5, 9, random);
  });

export const paintRoofing = (random: Random): CanvasTexture =>
  paintTexture(128, 128, (base6, floor7) => {
    floor7(0, 0, 128, 128, '#f0f1ee');
    for (let x = 0; x < 128; x += 32) floor7(x, 0, 2, 128, '#c3c7c4');
    for (let y = 0; y < 128; y += 32) floor7(0, y, 128, 1, '#d4d7d4');
    addGrain(base6, 8, random);
  });

/** Closed panels between the floors and windows with the light of the offices behind them */
const PANES = ['#27312f', '#2b3634', '#2f3b38', '#242d2c', '#2a3533'];
const BRIGHT = ['#566b69', '#6d8582', '#475a59'];

/** Dark green glass front of the north side: five floors with posts and parapets */
export const paintOffice = (random: Random): CanvasTexture => {
  const map = paintTexture(512, 512, (base7, floor8) => {
    for (let radius4 = 0; radius4 < 10; radius4++)
      for (let step2 = 0; step2 < 12; step2++) {
        const color = radius4 % 2 ? PANES[Math.floor(random() * 5)] : BRIGHT[Math.floor(random() * 3)];
        floor8(step2 * 42.7, radius4 * 51.2, 42.7, 51.2, color ?? '');
      }
    for (let radius5 = 0; radius5 < 5; radius5++) {
      floor8(0, radius5 * 102.4 + 48, 512, 5, '#1a2221');
      floor8(0, radius5 * 102.4, 512, 6, '#1d2625');
    }
    for (let step3 = 0; step3 < 12; step3++) floor8(step3 * 42.7, 0, 3, 512, '#1f2928');
    floor8(0, 0, 7, 512, '#171e1d');
    floor8(256, 0, 7, 512, '#171e1d');
    const length = base7.createLinearGradient(0, 0, 512, 512);
    length.addColorStop(0, '#ffffff30');
    length.addColorStop(0.5, '#ffffff00');
    length.addColorStop(1, '#0a141240');
    floor8(0, 0, 512, 512, length);
  });
  map.anisotropy = 8;
  return map;
};

export const paintGlass = (): CanvasTexture =>
  paintTexture(128, 128, (base8, floor9) => {
    const length2 = base8.createLinearGradient(0, 0, 0, 128);
    length2.addColorStop(0, '#5f7886');
    length2.addColorStop(1, '#2a383f');
    floor9(0, 0, 128, 128, length2);
    floor9(0, 0, 4, 128, '#3a4146');
    floor9(64, 0, 3, 128, '#3a4146');
    floor9(0, 38, 128, 3, '#3a4146');
  });

/** Solar panels: 4 m with four columns and two rows, cells as thin lines. Uses no random numbers. */
export const paintSolar = (): CanvasTexture => {
  const map = paintTexture(256, 256, (_context, fill) => {
    fill(0, 0, 256, 256, '#24365e');
    for (let x = 0; x < 256; x += 16) fill(x, 0, 1, 256, '#3c507c');
    for (let y = 0; y < 256; y += 16) fill(0, y, 256, 1, '#34476f');
    for (let x = 0; x < 256; x += 64) fill(x, 0, 4, 256, '#aeb6c2');
    for (let y = 0; y < 256; y += 128) fill(0, y, 256, 4, '#aeb6c2');
  });
  map.anisotropy = 8;
  return map;
};
