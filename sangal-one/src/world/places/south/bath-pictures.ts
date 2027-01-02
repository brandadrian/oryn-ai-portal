import type { MeshStandardMaterial } from 'three';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

/** Painted pictures of the baths */
export interface BathPictures {
  /** Enamel sign of the community bath with a wreath and swallows */
  communityBath: MeshStandardMaterial;
  /** Irises and the year of building in the gable */
  iris: MeshStandardMaterial;
  /** Black swirls on the boards of the store house */
  swirl: MeshStandardMaterial;
  /** Slate of the curved spire */
  slate: MeshStandardMaterial;
}

const WREATH_LEAVES = 22;

function paintWreath(context: Context): void {
  for (let i = 0; i < WREATH_LEAVES; i++) {
    const angle = (i / WREATH_LEAVES) * 2 * Math.PI;
    const x = 128 + 104 * Math.cos(angle);
    const y = 70 + 44 * Math.sin(angle);
    context.fillStyle = i % 3 ? '#5b9a52' : '#d88a8f';
    context.beginPath();
    context.ellipse(x, y, i % 3 ? 10 : 7, 6, angle, 0, 7);
    context.fill();
  }
}

function paintSwallows(context: Context): void {
  context.fillStyle = '#8b8a80';
  for (const [x, side] of [
    [62, 1],
    [194, -1],
  ] as const) {
    context.beginPath();
    context.ellipse(x, 24, 24, 8, 0, 0, 7);
    context.fill();
    context.beginPath();
    context.moveTo(x - side * 20, 24);
    context.lineTo(x - side * 32, 15);
    context.lineTo(x - side * 32, 33);
    context.fill();
  }
  context.fillStyle = '#1c1c1c';
  context.beginPath();
  context.ellipse(128, 28, 8, 12, 0, 0, 7);
  context.fill();
  context.beginPath();
  context.arc(131, 13, 6, 0, 7);
  context.fill();
}

const paintCommunityBath = ([first, second]: readonly [string, string]) =>
  paintTexture(256, 128, (context, fill) => {
    fill(0, 0, 256, 128, '#ecd9b4');
    context.strokeStyle = '#b99a6a';
    context.lineWidth = 3;
    context.strokeRect(3, 3, 250, 122);
    paintWreath(context);
    paintSwallows(context);
    context.font = 'bold 19px Georgia';
    context.textAlign = 'center';
    context.fillText(first, 128, 66);
    context.fillText(second, 128, 88);
  });

function paintIrisStems(context: Context, side: number): void {
  context.beginPath();
  context.moveTo(128, 112);
  context.bezierCurveTo(128 + side * 50, 110, 128 + side * 60, 80, 128 + side * 44, 58);
  context.stroke();
  context.beginPath();
  context.moveTo(128, 112);
  context.bezierCurveTo(128 + side * 30, 100, 128 + side * 30, 70, 128 + side * 16, 46);
  context.stroke();
  for (const [x, y] of [
    [44, 54],
    [16, 40],
  ] as const) {
    context.fillStyle = '#f6f0f2';
    context.beginPath();
    context.ellipse(128 + side * x, y, 11, 7, side * 0.5, 0, 7);
    context.fill();
    context.fillStyle = '#8b6fb0';
    context.beginPath();
    context.ellipse(128 + side * x, y + 5, 4, 7, 0, 0, 7);
    context.fill();
  }
}

const paintIris = ([first, second]: readonly [string, string]) =>
  paintTexture(256, 128, (context, fill) => {
    fill(0, 0, 256, 128, '#ece2c4');
    context.strokeStyle = '#6f9a58';
    context.lineWidth = 4;
    for (const side of [-1, 1]) paintIrisStems(context, side);
    context.fillStyle = '#3a3d40';
    context.font = 'bold 17px Georgia';
    context.textAlign = 'center';
    context.fillText(first, 78, 104);
    context.fillText(second, 178, 104);
  });

const paintSwirl = () =>
  paintTexture(64, 96, (context, fill) => {
    fill(0, 0, 64, 96, '#efe9d8');
    context.translate(32, 48);
    context.fillStyle = '#45413b';
    for (let i = 0; i < 8; i++) {
      context.rotate(Math.PI / 4);
      context.beginPath();
      context.moveTo(0, 0);
      context.quadraticCurveTo(18, 8, 12, 60);
      context.lineTo(30, 60);
      context.quadraticCurveTo(30, 4, 0, 0);
      context.fill();
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.strokeStyle = '#45413b';
    context.lineWidth = 5;
    context.strokeRect(2, 2, 60, 92);
  });

const paintSlate = (random: Random) =>
  paintTexture(64, 64, (context, fill) => {
    fill(0, 0, 64, 64, '#4b4846');
    for (let x = 0; x < 64; x += 16) fill(x, 0, 2, 64, '#2e2c2b');
    for (let i = 0; i < 20; i++) fill(random() * 64, random() * 64, 2 + random() * 8, 1, '#77706a55');
    addGrain(context, 16, random);
  });

export const createBathPictures = (
  random: Random,
  texts: { communityBath: readonly [string, string]; built: readonly [string, string] },
): BathPictures => ({
  communityBath: createSurface(paintCommunityBath(texts.communityBath)),
  iris: createSurface(paintIris(texts.built)),
  swirl: createSurface(paintSwirl()),
  slate: createSurface(paintSlate(random)),
});
