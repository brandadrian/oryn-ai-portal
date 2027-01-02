import { drawNarrowArch } from './north-arches';
import { PhotoFront } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { drawDormers, drawWindows } from './photo-windows';

const STONE = 0xb9b5a6;
const DARK = 0x2f3336;
const WOOD = 0x3a2f2a;

function drawUpper(front: PhotoFront): void {
  for (const column of [1055, 1079, 1103, 1158, 1199, 1241, 1299, 1321, 1343])
    drawNarrowArch(front, column, [708, 743], {
      half: 0.29,
      color: STONE,
      frame: [0.13, 0.12],
      bar: [0.05, 0.04],
    });
  front.band([745, 752], 0.18, STONE);
  front.band([674, 688], 0.75, 0x8d8b82);
  drawWindows(front, [[1078, 1199, 1318], 36], [785, 843], STONE);
  drawWindows(front, [[1155, 1243], 18], [785, 843], STONE, { bars: 0 });
  drawWindows(front, [[1078, 1199, 1318], 36], [880, 942], STONE);
  front.box([1003, 1390], [962, 1205], 0.1, 0xcbc8bb);
  front.band([962, 970], 0.24, STONE);
  for (const column of [1041, 1103, 1164, 1226, 1288, 1349])
    drawWindows(front, [[column], 38], [985, 1026], STONE, { bars: 3, sash: DARK, out: 0.13 });
  front.band([1030, 1034], 0.16, STONE);
  front.band([1076, 1086], 0.2, STONE);
}

function drawShops(front: PhotoFront): void {
  const { ball } = front.kit.site.tools.shapes;
  const { cylinder } = front.kit.site.bodies;
  for (const column of [1118, 1268]) {
    front.lump(ball, [front.across(column), front.up(1055), 0.14], [0.5, 0.6, 0.1], WOOD);
    front.lump(cylinder, [front.across(column), front.up(1045), 0.14], [1, 0.08, 0.12], WOOD);
  }
  for (const columns of [
    [1033, 1069],
    [1098, 1145],
    [1170, 1220],
    [1248, 1296],
    [1320, 1369],
  ] as const)
    front.shop(columns, [1092, 1200], 3, { mullions: 2, color: DARK, out: 0.13 });
  for (const column of [1083, 1158, 1234, 1308]) {
    front.part([front.across(column), front.up(1125), 0.3], [0.22, 0.4, 0.25], 0xf3e3b8);
    front.part([front.across(column), front.up(1158), 0.14], [0.34, 0.75, 0.08], 0x2b2e30);
  }
}

/** Bohl 4: US-Mex */
export function drawBohl4(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [-26.35, -191.25, -40, -189.95],
    base: -3,
    eave: 15.1,
    photo: [1003, 1390, 1205, 676],
  });
  drawUpper(front);
  front.sign({ text: 'US-MEX', color: '#c93a2b', font: 'bold 58px Georgia' }, [1191, 1055], 1.75, 0.2);
  drawShops(front);
  drawDormers(front, [[1082, 1204, 1318], 26], [628, 658], 0x3f4143);
}
