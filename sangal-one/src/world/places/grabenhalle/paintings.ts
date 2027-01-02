import type { MeshStandardMaterial } from 'three';
import type { GrabenhalleContent } from '../../../content/schemas/grabenhalle';
import { createRandomFor, type Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';

const FULL_TURN = 7;
const LOGO_SEED = 1984;

function paintFlowerWheel(context: Context, fill: Fill): void {
  fill(0, 0, 560, 256, '#2c6f86');
  for (let i = 0; i < 9; i++) {
    context.fillStyle = ['#e0a23a', '#c9473c', '#3f8f6a', '#e6dcc2'][i % 4] ?? '';
    context.beginPath();
    context.ellipse(60 + i * 64, 236 - (i % 3) * 18, 46, 24, i, 0, FULL_TURN);
    context.fill();
  }
  for (let radius = 118; radius > 12; radius -= 21) {
    context.fillStyle =
      ['#f0e3c0', '#c8433a', '#e7a63c', '#3c8a78', '#f0e3c0'][((radius / 21) | 0) % 5] ?? '';
    context.beginPath();
    for (let angle = 0; angle <= 6.3; angle += 0.05) {
      const reach = radius + radius * 0.14 * Math.cos(angle * 10);
      context.lineTo(210 + reach * Math.cos(angle), 124 + reach * Math.sin(angle));
    }
    context.fill();
  }
}

function paintFigures(context: Context): void {
  context.fillStyle = '#1f2528';
  context.beginPath();
  context.arc(210, 112, 11, 0, FULL_TURN);
  context.fill();
  context.beginPath();
  context.ellipse(210, 140, 17, 22, 0, 0, FULL_TURN);
  context.fill();
  context.fillStyle = '#d8653c';
  context.beginPath();
  context.arc(430, 96, 58, 0, FULL_TURN);
  context.fill();
  context.fillStyle = '#f0e3c0';
  for (const side of [-1, 1]) {
    context.beginPath();
    context.ellipse(430 + side * 22, 88, 13, 9, 0, 0, FULL_TURN);
    context.fill();
  }
  context.fillStyle = '#1f2528';
  for (const side of [-1, 1]) {
    context.beginPath();
    context.arc(430 + side * 22, 88, 5, 0, FULL_TURN);
    context.fill();
  }
  context.fillRect(404, 120, 52, 7);
}

function paintZigzag(context: Context): void {
  for (let y = -60; y < 320; y += 36) {
    context.fillStyle = ((y / 36) | 0) % 2 ? '#f4f2ec' : '#17191b';
    context.beginPath();
    context.moveTo(560, y);
    for (let x = 560; x <= 900; x += 42) context.lineTo(x, y + (((x - 560) / 42) % 2 ? 26 : 0));
    for (let x = 896; x >= 560; x -= 42) context.lineTo(x, y + 36 + (((x - 560) / 42) % 2 ? 26 : 0));
    context.fill();
  }
}

function paintLines(context: Context): void {
  context.lineWidth = 9;
  context.strokeStyle = '#4f9ac0';
  context.beginPath();
  context.moveTo(905, 190);
  context.bezierCurveTo(930, 80, 960, 240, 1010, 90);
  context.stroke();
  context.strokeStyle = '#d2517c';
  context.beginPath();
  context.moveTo(900, 90);
  context.bezierCurveTo(950, 30, 950, 170, 1015, 200);
  context.stroke();
}

/** Mural: wheel of flowers with a figure, beside it black and white zigzag bands */
export function createMural(random: Random): MeshStandardMaterial {
  const picture = paintTexture(1024, 256, (context, fill) => {
    fill(0, 0, 1024, 256, '#a7a69f');
    addGrain(context, 24, random);
    context.save();
    context.beginPath();
    context.rect(0, 0, 560, 256);
    context.clip();
    paintFlowerWheel(context, fill);
    paintFigures(context);
    context.restore();
    context.save();
    context.beginPath();
    context.rect(560, 0, 330, 256);
    context.clip();
    paintZigzag(context);
    context.restore();
    paintLines(context);
  });
  return createPlacedSurface(picture, 0xf3f1ea);
}

const POSTER_PX = 85.3;

function paintPosterShape(context: Context, i: number, x: number): void {
  if (i % 3 === 0) {
    context.beginPath();
    context.arc(x + 42, 50, 24, 0, FULL_TURN);
    context.fill();
  } else if (i % 3 === 1)
    for (let j = 0; j < 5; j++) context.fillRect(x + 12 + j * 13, 24 + j * 7, 8, 54 - j * 7);
  else {
    context.beginPath();
    context.moveTo(x + 42, 18);
    context.lineTo(x + 70, 76);
    context.lineTo(x + 14, 76);
    context.fill();
  }
}

/** Posters in world format side by side, own designs */
export function createPosters(posters: GrabenhalleContent['posters']): MeshStandardMaterial {
  const picture = paintTexture(512, 128, (context, fill) => {
    posters.forEach(({ ground, ink, word }, i) => {
      const x = i * POSTER_PX;
      fill(x, 0, POSTER_PX, 128, '#d8d6ce');
      fill(x + 4, 4, 77, 120, ground);
      context.fillStyle = ink;
      paintPosterShape(context, i, x);
      context.font = 'bold 15px Arial';
      context.textAlign = 'center';
      context.fillText(word, x + 42, 98);
      context.fillRect(x + 14, 106, 56, 3);
      context.fillRect(x + 22, 112, 40, 3);
    });
  });
  return createPlacedSurface(picture);
}

/** Round black logo full of stickers */
export function createLogo(logo: GrabenhalleContent['logo']): MeshStandardMaterial {
  const picture = paintTexture(256, 256, (context) => {
    context.clearRect(0, 0, 256, 256);
    context.fillStyle = logo.ground;
    context.beginPath();
    context.arc(128, 128, 124, 0, FULL_TURN);
    context.fill();
    const random = createRandomFor(LOGO_SEED);
    for (let i = 0; i < 46; i++) {
      const angle = random() * FULL_TURN;
      const distance = 40 + random() * 76;
      context.save();
      context.translate(128 + distance * Math.cos(angle), 128 + distance * Math.sin(angle));
      context.rotate(random() * 6);
      context.globalAlpha = 0.8;
      context.fillStyle = logo.stickers[i % logo.stickers.length] ?? '';
      context.fillRect(-9, -6, 10 + random() * 12, 7 + random() * 8);
      context.restore();
    }
    context.fillStyle = logo.color;
    context.font = 'bold 120px Arial';
    context.textAlign = 'center';
    context.fillText(logo.text, 128, 164);
  });
  const material = createPlacedSurface(picture);
  material.alphaTest = 0.5;
  return material;
}
