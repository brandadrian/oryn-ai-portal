import { CylinderGeometry, type Material } from 'three';
import { createPlacedSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import { finishFront } from './front-finish';
import { PhotoFront } from './photo-front';
import { GEORGIA, type PhotoKit } from './photo-kit';
import { drawDormers, drawWindows } from './photo-windows';
import { drawOrielWindows } from './round-oriel';

const STONE_24 = 0xbdb39c;
const TRIM_22 = 0xb5b6ae;

function drawBandedFront(front: PhotoFront): void {
  const { arches, glass } = front.kit.site;
  drawWindows(front, [[127, 224, 320], 50], [82, 122], STONE_24);
  drawWindows(front, [[227, 326], 54], [160, 213], STONE_24, { hood: 1 });
  front.band([415, 418], 0.1, STONE_24);
  for (const column of [228, 332]) {
    front.sheet(arches.pane([1.35, 1.1, 2.1]), glass.arch, [front.across(column), front.up(312), 0.05]);
    front.lump(
      arches.ring([1.35, 1.1, 2.1], 0.2, 0.1),
      [front.across(column), front.up(312), 0.03],
      [1, 1, 1],
      STONE_24,
    );
    drawWindows(front, [[column], 78], [355, 410], STONE_24, { bars: 3 });
    for (const beside of [-0.45, 0.45])
      front.part([front.across(column) + beside, front.up(287), 0.09], [0.07, 1.7, 0.06], 0xffffff);
  }
  front.box([60, 378], [418, 575], 0.06, 0xa9a696);
  for (const [left, right] of [
    [82, 160],
    [192, 268],
    [302, 378],
  ] as const)
    front.shop([left, right], [464, 572], 5, { mullions: 2 });
}

/** Tin roof above the shops */
function drawShopRoof(front: PhotoFront): void {
  const { length } = front;
  front.kit.site.batch.quad(
    front.kit.slateRoof,
    [
      front.at(-length / 2 - 0.2, front.up(455), 1.5),
      front.at(length / 2, front.up(455), 1.5),
      front.at(length / 2, front.up(418), 0.1),
      front.at(-length / 2 - 0.2, front.up(418), 0.1),
    ],
    4,
    1,
  );
  front.part([0, front.up(457), 0.78], [length + 0.3, 0.14, 1.5], 0x8f9290);
}

/** Round oriel at the corner to the Augustinergässchen */
function drawCornerOriel(front: PhotoFront): void {
  const { site, slateRoof } = front.kit;
  const [x, , z] = front.at(front.across(105), 0, 0.1);
  const wall = site.city.wallOf('311073818');
  const height = (row: number): number => 0.5 + front.up(row);
  const radius = 1.75;
  const ring = (top: number, bottom: number, size: number, material: Material): void => {
    const geometry = new CylinderGeometry(size, size, height(top) - height(bottom), 20);
    addMesh(site.scene, geometry, material, [x, (height(top) + height(bottom)) / 2, z]);
  };
  ring(140, 415, radius, wall);
  ring(132, 142, radius + 0.25, slateRoof);
  ring(205, 242, radius + 0.06, createPlacedSurface(site.tools.kit.plasters.get(30, false), 0xb5a88c));
  ring(302, 312, radius + 0.12, wall);
  ring(412, 420, radius + 0.14, wall);
  drawOrielWindows(front, {
    x,
    z,
    radius,
    height,
    rows: [
      [152, 202],
      [250, 300],
      [346, 402],
    ],
    angles: [-0.95, -0.32, 0.32, 0.95],
    width: 0.85,
    color: STONE_24,
  });
}

/** Nr. 24: carved band, tin roof above the shops */
export function drawNr24(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr24',
    line: [-183.2, -174.1, -172.2, -174.8],
    base: 0.5,
    eave: 18.2,
    photo: [60, 378, 575, 45],
  });
  drawBandedFront(front);
  drawShopRoof(front);
  drawCornerOriel(front);
  finishFront(front);
}

function drawCornerHouseFront(front: PhotoFront): void {
  const columns = [574, 654, 735];
  drawWindows(front, [[...columns, 820], 56], [138, 181], TRIM_22, { bars: 3 });
  for (const rows of [
    [222, 267],
    [307, 352],
    [395, 440],
  ] as const)
    drawWindows(front, [columns, 55], rows, TRIM_22, { bars: 3 });
  front.band([183, 188], 0.12, TRIM_22);
  front.band([376, 380], 0.1, TRIM_22);
  front.band([446, 451], 0.14, TRIM_22);
  front.band([104, 112], 0.6, 0xb9b4a6);
  for (const column of columns) front.box([column - 26, column + 26], [274, 298], 0.06, 0xd8cba6);
  front.box([515, 890], [500, 580], 0.06, 0xb0b0a6);
  front.shop([551, 597], [497, 580], 3, { mullions: 2, color: 0x1f3b36 });
  front.shop([632, 760], [497, 580], 3, { mullions: 4, color: 0x1f3b36 });
  front.shop([800, 847], [500, 580], 3, { mullions: 2, color: 0x1f3b36 });
  front.sign({ text: 'HOY', color: '#3a3a38', font: GEORGIA }, [695, 474], 1, 0.1);
}

function drawTowerOriel(front: PhotoFront): void {
  const { site, slateRoof } = front.kit;
  const [x, , z] = front.at(front.across(838), 0, -0.15);
  const height = (row: number): number => 0.1 + front.up(row);
  const radius = 1.95;
  const wall = site.city.wallOf('311073803');
  const add = (size: [number, number, number], material: Material, y: number): void => {
    addMesh(site.scene, new CylinderGeometry(...size, 22), material, [x, y, z]);
  };
  add([radius, radius, height(192) - height(446)], wall, (height(192) + height(446)) / 2);
  add([radius, 0.5, height(446) - height(482)], wall, (height(446) + height(482)) / 2);
  add([radius + 0.2, radius + 0.25, 0.3], slateRoof, height(190));
  for (const row of [290, 377, 447]) add([radius + 0.1, radius + 0.1, 0.22], wall, height(row));
  drawOrielWindows(front, {
    x,
    z,
    radius,
    height,
    rows: [
      [205, 262],
      [295, 350],
      [388, 440],
    ],
    angles: [-0.9, -0.3, 0.3, 0.9],
    width: 0.9,
    color: TRIM_22,
  });
}

/** Nr. 22: corner house with a round oriel */
export function drawNr22(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr22',
    line: [-172.1, -174.8, -160.2, -175.4],
    base: 0.1,
    eave: 16.8,
    photo: [515, 890, 580, 105],
  });
  drawCornerHouseFront(front);
  drawTowerOriel(front);
  drawDormers(front, [[578, 656, 734], 30], [62, 93], 0x4c5052);
  finishFront(front);
}
