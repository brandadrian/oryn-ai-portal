import { ClampToEdgeWrapping, type CanvasTexture } from 'three';
import type { StadiumContent } from '../../../content/schemas/stadium';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';

/** Pixels per metre of the pitch */
const knee = 17.3;
const LINE = '#f6f6f0';

function paintStripes(base: Context, floor: Fill, [px, py]: readonly [number, number], random: Random): void {
  for (let i = 0; i < 14; i++)
    floor(px + i * 7.5 * knee, py, 7.5 * knee, 68 * knee, i % 2 ? '#58943c' : '#609e42');
  floor(px - 3 * knee, py - 3 * knee, 111 * knee, 3 * knee, '#467f33');
  floor(px - 3 * knee, py + 68 * knee, 111 * knee, 3 * knee, '#467f33');
  floor(px - 3 * knee, py, 3 * knee, 68 * knee, '#467f33');
  floor(px + 105 * knee, py, 3 * knee, 68 * knee, '#467f33');
  addGrain(base, 9, random);
}

function paintArcs(base2: Context, [atX, atY]: readonly [number, number]): void {
  base2.beginPath();
  base2.arc(atX + 52.5 * knee, atY + 34 * knee, 9.15 * knee, 0, 7);
  base2.stroke();
  base2.beginPath();
  base2.arc(atX + 11 * knee, atY + 34 * knee, 9.15 * knee, -0.93, 0.93);
  base2.stroke();
  base2.beginPath();
  base2.arc(atX + 94 * knee, atY + 34 * knee, 9.15 * knee, Math.PI - 0.93, Math.PI + 0.93);
  base2.stroke();
  base2.fillStyle = LINE;
  for (const [first, second] of [
    [52.5, 34],
    [11, 34],
    [94, 34],
  ] as const) {
    base2.beginPath();
    base2.arc(atX + first * knee, atY + second * knee, 0.28 * knee, 0, 7);
    base2.fill();
  }
}

function paintLines(base3: Context, [atX2, atY2]: readonly [number, number]): void {
  base3.strokeStyle = LINE;
  base3.lineWidth = 0.17 * knee;
  const turned = (first2: number, second2: number, third: number, fourth: number): void => {
    base3.strokeRect(atX2 + first2 * knee, atY2 + second2 * knee, third * knee, fourth * knee);
  };
  turned(0, 0, 105, 68);
  turned(52.5, 0, 0, 68);
  turned(0, 13.84, 16.5, 40.32);
  turned(88.5, 13.84, 16.5, 40.32);
  turned(0, 24.84, 5.5, 18.32);
  turned(99.5, 24.84, 5.5, 18.32);
  paintArcs(base3, [atX2, atY2]);
}

/** Pitch with its surround, mown stripes and lines */
export const paintPitch = (random: Random): CanvasTexture => {
  const map = paintTexture(2048, 1363, (base4, floor2, deep, rise) => {
    floor2(0, 0, deep, rise, '#3f7a30');
    const corner = [(deep - 105 * knee) / 2, (rise - 68 * knee) / 2] as const;
    paintStripes(base4, floor2, corner, random);
    paintLines(base4, corner);
  });
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.anisotropy = 16;
  return map;
};

export const paintNet = (): CanvasTexture =>
  paintTexture(64, 64, (_g, floor3) => {
    for (let i = 0; i < 64; i += 16) {
      floor3(i, 0, 3, 64, '#ffffffb0');
      floor3(0, i, 64, 3, '#ffffffb0');
    }
  });

export const paintScreen = ({ club, city, score, minute }: StadiumContent['screen']): CanvasTexture =>
  paintTexture(512, 256, (base5, floor4) => {
    floor4(0, 0, 512, 256, '#0e1417');
    floor4(10, 10, 492, 236, '#0f7c42');
    floor4(10, 10, 492, 48, '#0a5a30');
    base5.fillStyle = '#ffffff';
    base5.textAlign = 'center';
    base5.font = 'bold 34px Arial';
    base5.fillText(club, 256, 46);
    base5.font = 'bold 44px Arial';
    base5.fillText(city, 256, 112);
    base5.font = 'bold 92px Arial';
    base5.fillText(score, 256, 202);
    base5.font = 'bold 26px Arial';
    base5.fillText(minute, 256, 236);
  });

export const paintBoards = (words: StadiumContent['boards']): CanvasTexture => {
  const map = paintTexture(2048, 64, (base6, floor5) => {
    base6.textAlign = 'center';
    words.forEach(([tile, bg, fg], i) => {
      floor5(i * 256, 0, 256, 64, bg);
      base6.fillStyle = fg;
      base6.font = 'bold 38px Arial';
      base6.fillText(tile, i * 256 + 128, 46, 236);
    });
  });
  map.anisotropy = 8;
  return map;
};

export const paintSign = (text: string, bg: string, fg: string, deep2 = 1024): CanvasTexture =>
  paintTexture(deep2, 128, (base7, floor6) => {
    floor6(0, 0, deep2, 128, bg);
    base7.fillStyle = fg;
    base7.font = 'bold 84px Arial';
    base7.textAlign = 'center';
    base7.fillText(text, deep2 / 2, 94, deep2 - 40);
  });

/** Single letters on clear ground, spread over the whole width with the same gap between them */
export const paintFreeLetters = (
  text: string,
  fg: string,
  { width = 2048, font = 'bold 150px Arial', baseline = 117 } = {},
): CanvasTexture =>
  paintTexture(width, 128, (base8) => {
    base8.fillStyle = fg;
    base8.font = font;
    const letters = Array.from(text);
    const widths = letters.map((letter) => base8.measureText(letter).width);
    const free = width - widths.reduce((sum, one) => sum + one, 0);
    const gap = free / letters.length;
    let at = gap / 2;
    letters.forEach((letter, i) => {
      base8.fillText(letter, at, baseline);
      at += (widths[i] ?? 0) + gap;
    });
  });

export const paintPylon = ({ pylonTitle, pylonShops }: StadiumContent): CanvasTexture =>
  paintTexture(128, 1024, (base9, floor7) => {
    floor7(0, 0, 128, 1024, '#f1f1ec');
    floor7(0, 0, 128, 150, '#ffffff');
    base9.fillStyle = '#1f4fa0';
    base9.textAlign = 'center';
    base9.font = 'bold 27px Arial';
    base9.fillText(pylonTitle[0], 64, 64, 118);
    base9.fillText(pylonTitle[1], 64, 104, 118);
    pylonShops.forEach(([tile2, second3, third3], i) => {
      floor7(10, 170 + i * 78, 108, 62, second3);
      base9.fillStyle = third3;
      base9.font = 'bold 27px Arial';
      base9.fillText(tile2, 64, 211 + i * 78, 96);
    });
  });
