import { ClampToEdgeWrapping, type CanvasTexture } from 'three';
import type { StadiumContent } from '../../../content/schemas/stadium';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';

/** Pixels per metre of the pitch */
const K = 17.3;
const LINE = '#f6f6f0';

function paintStripes(g: Context, f: Fill, [px, py]: readonly [number, number], random: Random): void {
  for (let i = 0; i < 14; i++) f(px + i * 7.5 * K, py, 7.5 * K, 68 * K, i % 2 ? '#58943c' : '#609e42');
  f(px - 3 * K, py - 3 * K, 111 * K, 3 * K, '#467f33');
  f(px - 3 * K, py + 68 * K, 111 * K, 3 * K, '#467f33');
  f(px - 3 * K, py, 3 * K, 68 * K, '#467f33');
  f(px + 105 * K, py, 3 * K, 68 * K, '#467f33');
  addGrain(g, 9, random);
}

function paintArcs(g: Context, [X, Y]: readonly [number, number]): void {
  g.beginPath();
  g.arc(X + 52.5 * K, Y + 34 * K, 9.15 * K, 0, 7);
  g.stroke();
  g.beginPath();
  g.arc(X + 11 * K, Y + 34 * K, 9.15 * K, -0.93, 0.93);
  g.stroke();
  g.beginPath();
  g.arc(X + 94 * K, Y + 34 * K, 9.15 * K, Math.PI - 0.93, Math.PI + 0.93);
  g.stroke();
  g.fillStyle = LINE;
  for (const [a, b] of [
    [52.5, 34],
    [11, 34],
    [94, 34],
  ] as const) {
    g.beginPath();
    g.arc(X + a * K, Y + b * K, 0.28 * K, 0, 7);
    g.fill();
  }
}

function paintLines(g: Context, [X, Y]: readonly [number, number]): void {
  g.strokeStyle = LINE;
  g.lineWidth = 0.17 * K;
  const R = (a: number, b: number, c: number, d: number): void => {
    g.strokeRect(X + a * K, Y + b * K, c * K, d * K);
  };
  R(0, 0, 105, 68);
  R(52.5, 0, 0, 68);
  R(0, 13.84, 16.5, 40.32);
  R(88.5, 13.84, 16.5, 40.32);
  R(0, 24.84, 5.5, 18.32);
  R(99.5, 24.84, 5.5, 18.32);
  paintArcs(g, [X, Y]);
}

/** Pitch with its surround, mown stripes and lines */
export const paintPitch = (random: Random): CanvasTexture => {
  const map = paintTexture(2048, 1363, (g, f, w, h) => {
    f(0, 0, w, h, '#3f7a30');
    const corner = [(w - 105 * K) / 2, (h - 68 * K) / 2] as const;
    paintStripes(g, f, corner, random);
    paintLines(g, corner);
  });
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.anisotropy = 16;
  return map;
};

export const paintNet = (): CanvasTexture =>
  paintTexture(64, 64, (_g, f) => {
    for (let i = 0; i < 64; i += 16) {
      f(i, 0, 3, 64, '#ffffffb0');
      f(0, i, 64, 3, '#ffffffb0');
    }
  });

export const paintScreen = ({ club, city, score, minute }: StadiumContent['screen']): CanvasTexture =>
  paintTexture(512, 256, (g, f) => {
    f(0, 0, 512, 256, '#0e1417');
    f(10, 10, 492, 236, '#0f7c42');
    f(10, 10, 492, 48, '#0a5a30');
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = 'bold 34px Arial';
    g.fillText(club, 256, 46);
    g.font = 'bold 44px Arial';
    g.fillText(city, 256, 112);
    g.font = 'bold 92px Arial';
    g.fillText(score, 256, 202);
    g.font = 'bold 26px Arial';
    g.fillText(minute, 256, 236);
  });

export const paintBoards = (words: StadiumContent['boards']): CanvasTexture => {
  const map = paintTexture(2048, 64, (g, f) => {
    g.textAlign = 'center';
    words.forEach(([t, bg, fg], i) => {
      f(i * 256, 0, 256, 64, bg);
      g.fillStyle = fg;
      g.font = 'bold 38px Arial';
      g.fillText(t, i * 256 + 128, 46, 236);
    });
  });
  map.anisotropy = 8;
  return map;
};

export const paintSign = (text: string, bg: string, fg: string, w = 1024): CanvasTexture =>
  paintTexture(w, 128, (g, f) => {
    f(0, 0, w, 128, bg);
    g.fillStyle = fg;
    g.font = 'bold 84px Arial';
    g.textAlign = 'center';
    g.fillText(text, w / 2, 94, w - 40);
  });

/** Single letters on clear ground */
export const paintFreeLetters = (text: string, fg: string): CanvasTexture =>
  paintTexture(2048, 128, (g) => {
    g.fillStyle = fg;
    g.font = 'bold 128px Arial';
    g.textAlign = 'center';
    const n = text.length;
    [...text].forEach((c, i) => {
      g.fillText(c, (2048 * (i + 0.5)) / n, 110);
    });
  });

export const paintPylon = ({ pylonTitle, pylonShops }: StadiumContent): CanvasTexture =>
  paintTexture(128, 1024, (g, f) => {
    f(0, 0, 128, 1024, '#f1f1ec');
    f(0, 0, 128, 150, '#ffffff');
    g.fillStyle = '#1f4fa0';
    g.textAlign = 'center';
    g.font = 'bold 27px Arial';
    g.fillText(pylonTitle[0], 64, 64, 118);
    g.fillText(pylonTitle[1], 64, 104, 118);
    pylonShops.forEach(([t, b, c], i) => {
      f(10, 170 + i * 78, 108, 62, b);
      g.fillStyle = c;
      g.font = 'bold 27px Arial';
      g.fillText(t, 64, 211 + i * 78, 96);
    });
  });
