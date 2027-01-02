import type { Context, Fill } from '../../../rendering/canvas-texture';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import type { OldTownSite } from '../old-town-site';
import type { Gables } from './gables';
import { HouseWall } from './house-wall';
import { drawWoodenBalcony } from './wall-parts';

type Ellipse = (x: number, y: number, size: readonly [number, number], color: string, turn?: number) => void;

function paintClimbers(context: Context, ellipse: Ellipse): void {
  for (const side of [0, 1]) {
    const x = side ? 480 : 32;
    context.strokeStyle = '#7fa37a';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x, 660);
    context.bezierCurveTo(x + 20, 500, x - 20, 300, x, 60);
    context.stroke();
    for (let leaf = 0; leaf < 26; leaf++)
      ellipse(x + 15 * Math.sin(leaf * 2.1), 80 + leaf * 17, [12, 7], leaf % 2 ? '#8fb487' : '#6f9c70', leaf);
  }
}

function paintApothecary(context: Context, fill: Fill, ellipse: Ellipse): void {
  ellipse(256, 150, [74, 74], '#dfe4c6');
  fill(150, 330, 212, 62, '#a9d0d4');
  for (let wave = 0; wave < 7; wave++) ellipse(165 + wave * 30, 338, [18, 7], '#d6e9e6');
  context.fillStyle = '#c98f52';
  context.beginPath();
  context.moveTo(140, 270);
  context.lineTo(372, 270);
  context.lineTo(340, 334);
  context.lineTo(176, 334);
  context.fill();
  fill(186, 236, 54, 36, '#b5713f');
  fill(290, 240, 46, 32, '#c9a46a');
  context.fillStyle = '#efe4c4';
  context.beginPath();
  context.moveTo(330, 120);
  context.quadraticCurveTo(400, 190, 346, 262);
  context.lineTo(322, 262);
  context.fill();
  ellipse(256, 108, [15, 18], '#c9895c');
  fill(242, 124, 28, 60, '#d99e70');
  fill(238, 178, 36, 40, '#d9b04a');
  context.strokeStyle = '#c9895c';
  context.lineWidth = 11;
  context.beginPath();
  context.moveTo(206, 160);
  context.lineTo(256, 136);
  context.lineTo(306, 112);
  context.moveTo(248, 214);
  context.lineTo(240, 262);
  context.moveTo(264, 214);
  context.lineTo(276, 262);
  context.stroke();
}

function paintNameAndFlowers(context: Context, fill: Fill, ellipse: Ellipse): void {
  fill(110, 470, 292, 46, '#b5473a');
  context.fillStyle = '#f3e3b4';
  context.font = 'bold 34px Georgia';
  context.textAlign = 'center';
  context.fillText('Falken-Drogerie', 256, 505);
  for (const x of [176, 336]) {
    ellipse(x, 590, [34, 64], '#cfe0c8');
    context.strokeStyle = '#86a980';
    context.lineWidth = 5;
    context.strokeRect(x - 4, 560, 8, 140);
  }
  ellipse(44, 600, [18, 54], '#b5372f');
  ellipse(44, 540, [11, 12], '#e6c4a0');
  fill(0, 748, 512, 46, '#b5513f');
  for (let flower = 0; flower < 16; flower++) ellipse(18 + flower * 32, 771, [7, 7], '#f3ead0');
}

function paintMural(context: Context, fill: Fill): void {
  fill(0, 0, 512, 800, '#eceee0');
  const ellipse: Ellipse = (x, y, [radiusX, radiusY], color, turn = 0) => {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, turn, 0, 7);
    context.fill();
  };
  paintClimbers(context, ellipse);
  paintApothecary(context, fill, ellipse);
  paintNameAndFlowers(context, fill, ellipse);
}

/** Falken Drogerie at the Bohl: mural, red timber gables, band of flowers, and its neighbours */
export function drawFalkenDrogerie(site: OldTownSite, gables: Gables): void {
  let wall = new HouseWall(site, '729386769', -74, -233);
  wall.picture(
    createPlacedSurface(paintTexture(512, 800, paintMural), 0xffffff),
    [-wall.length / 2, wall.length / 2],
    wall.groundFloor + 0.15,
    wall.height - wall.groundFloor - 0.3,
    0.013,
  );
  gables.draw(wall, { along: 0.25, width: 2.3, height: 1.9, color: 0xf1ece0, beam: 0x8c2228 });
  for (const side of [-1, 1])
    gables.draw(wall, { along: side * 2.25 + 0.15, width: 1, height: 0.8, color: 0x8c2228, beam: 0x7a1d22 });
  drawWoodenBalcony(new HouseWall(site, '311107324', -69.4, -239));
  wall = new HouseWall(site, '311107320', -67, -250);
  gables.draw(wall, { along: -1, width: 2.4, height: 2.1, color: 0xecd592, beam: null });
  wall = new HouseWall(site, '431464608', -64, -258);
  gables.draw(wall, { along: -1.6, width: 2.1, height: 1.7, color: 0xefe6d2, beam: 0x7a2622 });
  gables.draw(wall, { along: 2, width: 1.9, height: 1.5, color: 0xefe6d2, beam: 0x7a2622 });
}
