import type { Context, Fill } from '../../../rendering/canvas-texture';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import type { OldTownSite } from '../old-town-site';
import type { Gables } from './gables';
import { HouseWall } from './house-wall';

const IVY_COLORS = [0x3f5a2c, 0x4f6b33, 0x46622f, 0x5a7238];

/** Garage door with horizontal slats */
function drawGarageDoor(
  wall: HouseWall,
  along: number,
  [width, height]: readonly [number, number],
  color: number,
): void {
  wall.add('part', [along, height / 2, 0.06], [width, height, 0.1], color);
  for (let slat = 1; slat < 4; slat++)
    wall.add('part', [along, (height * slat) / 4, 0.1], [width, 0.04, 0.1], 0x3a4246);
}

function drawIvy(wall: HouseWall): void {
  for (let leaf = 0; leaf < 130; leaf++) {
    const share = ((leaf * 37) % 131) / 131;
    const along = -0.6 + share * 6.2;
    const y =
      wall.height - 0.15 - (((leaf * 53) % 127) / 127) * (share < 0.3 ? 3.6 : share < 0.75 ? 1.4 : 2.4);
    wall.add('laub', [along, y, 0.08], [0.5 + (leaf % 4) * 0.1, 0.42, 0.3], IVY_COLORS[leaf % 4], leaf);
  }
}

/** Mural of the restaurant: a figure under an orange sail */
function paintMural(context: Context, fill: Fill): void {
  fill(0, 0, 256, 256, '#f3f1ea');
  context.fillStyle = '#e0913a';
  context.beginPath();
  context.moveTo(10, 200);
  context.bezierCurveTo(40, 60, 150, 10, 250, 20);
  context.lineTo(250, 120);
  context.bezierCurveTo(190, 110, 120, 170, 90, 236);
  context.fill();
  context.strokeStyle = '#f4d79a';
  context.lineWidth = 9;
  for (let line = 0; line < 5; line++) {
    context.beginPath();
    context.moveTo(40 + line * 26, 206 - line * 6);
    context.quadraticCurveTo(90 + line * 26, 90 - line * 10, 236, 46 + line * 15);
    context.stroke();
  }
  context.fillStyle = '#c9662a';
  context.beginPath();
  context.ellipse(150, 96, 15, 18, 0, 0, 7);
  context.fill();
  fill(140, 112, 22, 66, '#d9b08a');
  context.lineWidth = 12;
  context.strokeStyle = '#d9b08a';
  context.beginPath();
  context.moveTo(96, 110);
  context.lineTo(150, 124);
  context.lineTo(214, 70);
  context.moveTo(146, 176);
  context.lineTo(126, 232);
  context.moveTo(156, 176);
  context.lineTo(188, 226);
  context.stroke();
}

/** Zeughausgasse: gate, garages, dormer gables, ivy and the mural of the restaurant */
export function drawZeughausgasse(site: OldTownSite, gables: Gables): void {
  const gate = new HouseWall(site, '407508333', 70, 7);
  gate.add('ring', [0, 1.5, 0.05], [2.9, 1.55, 1], 0xc9c4b6);
  gate.add('arch', [0, 1.5, 0.16], [2.8, 1.5, 1], 0x4f9a62);
  gate.add('part', [0, 1.3, 0.14], [0.06, 2.6, 0.08], 0x1f4a30);
  let wall = new HouseWall(site, '404547795', 79, 10);
  drawGarageDoor(wall, -1.7, [2.6, 2.3], 0x55606a);
  drawGarageDoor(wall, 1.7, [2.6, 2.3], 0x3f5f86);
  wall = new HouseWall(site, '404547803', 88, 14);
  drawGarageDoor(wall, -2, [2.8, 2.3], 0x8a9298);
  drawGarageDoor(wall, 1.6, [2.8, 2.3], 0x55606a);
  gables.draw(new HouseWall(site, '1316080412', 93.5, 26), {
    along: 3.2,
    width: 3,
    height: 1.1,
    color: 0xeee6cb,
  });
  wall = new HouseWall(site, '1316080414', 111, 30.5);
  gables.draw(wall, { along: 2, width: 3.6, height: 1, color: 0xdedcd6 });
  drawGarageDoor(wall, -3.4, [2.6, 2.3], 0x9fa5a8);
  drawIvy(wall);
  wall = new HouseWall(site, '131608041', 75.3, 22.6);
  wall.picture(
    createPlacedSurface(paintTexture(256, 256, paintMural), 0xffffff),
    [-wall.length / 2 + 0.2, wall.length / 2 - 0.2],
    2.9,
    3.1,
    0.1,
  );
}
