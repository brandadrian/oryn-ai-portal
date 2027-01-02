import { CircleGeometry, type MeshStandardMaterial } from 'three';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import type { OldTownSite } from '../old-town-site';
import { HouseWall } from './house-wall';
import { drawArcade, drawBalcony } from './wall-parts';

const IRON = 0x24262a;

/** Clock face with hands, a new picture for each side */
function createClockFace(): MeshStandardMaterial {
  return createPlacedSurface(
    paintTexture(128, 128, (context, fill) => {
      fill(0, 0, 128, 128, '#22262a');
      context.translate(64, 64);
      context.fillStyle = '#f1eee4';
      context.beginPath();
      context.arc(0, 0, 58, 0, 7);
      context.fill();
      for (let hour = 0; hour < 12; hour++) {
        context.rotate(Math.PI / 6);
        fill(-2.5, -54, 5, 12, '#22262a');
      }
      context.rotate(3.6);
      fill(-3.5, -32, 7, 40, '#22262a');
      context.rotate(1.9);
      fill(-2.5, -46, 5, 54, '#22262a');
    }),
  );
}

/** Clock on a bracket, Marktgasse 23 */
function drawClock(site: OldTownSite): void {
  const wall = new HouseWall(site, '396666859', -23, -20);
  const middle = wall.frame.at(-wall.length / 2 + 0.5, wall.groundFloor + 1.9, 0.95);
  const turn = wall.frame.turn + Math.PI / 2;
  wall.add('part', [-wall.length / 2 + 0.5, wall.groundFloor + 2.55, 0.5], [0.07, 0.07, 1], IRON);
  for (const side of [0, Math.PI]) {
    const face = addMesh(site.scene, new CircleGeometry(0.62, 28), createClockFace(), [
      middle[0] + 0.1 * Math.sin(turn + side),
      middle[1],
      middle[2] + 0.1 * Math.cos(turn + side),
    ]);
    face.rotation.y = turn + side;
  }
  site.batch.part('part', middle, [0.9, 0.9, 0.16], [turn, 0], 0x22262a);
  site.batch.part('part', middle, [0.9, 0.9, 0.16], [turn, Math.PI / 4], 0x22262a);
}

/** Iron window bars on every floor */
function drawWindowBars(site: OldTownSite): void {
  const wall = new HouseWall(site, '311107333', -38, -83);
  const columns = Math.floor((wall.length - 0.5) / 3.1);
  for (let floor = 0; floor < wall.floors; floor++)
    for (let column = 0; column < columns; column++) {
      const along = ((column + 0.5) * wall.length) / columns - wall.length / 2;
      const y = wall.groundFloor + 0.15 + wall.floorHeight * (floor + 0.5) - 0.55;
      wall.add('part', [along, y + 0.3, 0.14], [1.5, 0.05, 0.05], 0x2c2e30);
      for (let bar = 0; bar < 9; bar++)
        wall.add('trim', [along + (bar / 8 - 0.5) * 1.46, y - 0.1, 0.14], [0.03, 0.8, 0.03], 0x2c2e30);
    }
}

/** Marktgasse: arches at 17 and 30, balconies, clock at 23 */
export function drawMarktgasse(site: OldTownSite): void {
  const straightFront = new HouseWall(site, '396666851', -21, 28);
  for (const side of [-1, 1])
    straightFront.add(
      'part',
      [side * (straightFront.length / 2 - 0.02), straightFront.height / 2, -0.24],
      [0.04, straightFront.height, 0.48],
      0xdfa090,
    );
  drawArcade(new HouseWall(site, '3111073332', -32, -67), 4, 0xa9aaa5, 2);
  drawArcade(new HouseWall(site, '860694644', -5, 59), 7, 0xb3a78d, 2.3, 0xc6bba2);
  const pillars = new HouseWall(site, '3111073331', -35.5, -75);
  for (const side of [-1, 1])
    pillars.add(
      'part',
      [side * 1.7, pillars.groundFloor / 2, 0.3],
      [0.55, pillars.groundFloor, 0.5],
      0x85867f,
    );
  drawBalcony(new HouseWall(site, '311107332', -41, -102), [1.3, 0], 2.8, 0.8, 0x8f8b80);
  drawBalcony(new HouseWall(site, '311107304', -51, -82), [0, 1], 2.9, 0.8, 0x9a9486);
  const corner = new HouseWall(site, '311107311', -48.5, -76);
  drawArcade(corner, 1, 0xa39d90, 3.6, 0xb8b2a4);
  drawBalcony(corner, [0, 0], corner.length - 0.3, 0.95, 0x8f897c);
  drawWindowBars(site);
  drawClock(site);
}
