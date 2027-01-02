import { finishFront } from './front-finish';
import { PhotoFront } from './photo-front';
import { ARIAL, type PhotoKit } from './photo-kit';
import { drawAwning, drawGable } from './photo-trim';
import { drawDormers, drawRailing, drawWindows } from './photo-windows';

/** Rows of windows with a small roof above some of them: top, bottom and hood */
function drawRows(
  front: PhotoFront,
  columns: [number[], number],
  color: number,
  rows: [number, number, number?][],
): void {
  for (const [top, bottom, hood] of rows)
    drawWindows(front, columns, [top, bottom], color, hood ? { hood } : {});
}

/** Nr. 16: Löwen Apotheke */
export function drawNr16(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr16',
    line: [-134.8, -187.3, -129.3, -191],
    base: -1.1,
    eave: 11.35,
    photo: [10, 240, 1222, 790],
  });
  const stone = 0xd9d5c9;
  const columns = [55, 122, 189];
  const pink = kit.site.city.wallOf('311104318');
  drawWindows(front, [columns, 36], [828, 873], stone, { hood: 1 });
  drawWindows(front, [[55, 189], 36], [930, 977], stone, { hood: 1 });
  drawWindows(front, [[122], 36], [930, 1005], stone, { hood: 1 });
  drawWindows(front, [columns, 36], [1033, 1080], stone, { hood: 1 });
  drawRailing(front, [87, 160], [965, 1005], 0.8);
  front.band([790, 803], 0.55, stone);
  front.box([12, 238], [1112, 1222], 0.07, 0xe9e6de);
  front.shop([22, 74], [1128, 1218], 0, { mullions: 2, color: 0x6b4a33 });
  front.shop([84, 160], [1128, 1218], 0, { mullions: 2, color: 0x6b4a33 });
  front.shop([172, 228], [1128, 1218], 0, { color: 0x6b4a33 });
  drawAwning(front, [14, 236], [1110, 1124], 0.9, ['#a3684c']);
  front.sign(
    { text: 'LÖWEN-APOTHEKE', color: '#54564f', font: 'bold 56px Gill Sans, Arial' },
    [124, 1098],
    0.85,
    0.1,
  );
  front.part([front.across(114), front.up(743), -0.9], [2.9, 2.75, 2.2], 0xefd5c6);
  drawWindows(front, [[113], 66], [708, 760], stone, { bars: 2, out: 0.22 });
  drawGable(front, [52, 175], [625, 697], [stone, pink], 0.22);
  finishFront(front);
}

/** Nr. 14: yellow house with a long balcony */
export function drawNr14(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr14',
    line: [-129.4, -191.1, -122, -196.4],
    base: -1.3,
    eave: 14.1,
    photo: [500, 815, 1222, 705],
  });
  const stone = 0xa3a89f;
  const columns = [544, 605, 668, 721, 777];
  drawRows(front, [columns, 31], stone, [
    [730, 774],
    [822, 872, 1],
    [918, 962],
    [1005, 1048],
  ]);
  drawRailing(front, [572, 755], [950, 986], 0.95);
  front.box([582, 747], [905, 911], 0.35, 0x4a4d4c);
  front.band([703, 718], 0.75, stone);
  for (let i = 0; i < 16; i++)
    front.part([(i / 15 - 0.5) * front.length * 0.96, front.up(724), 0.22], [0.18, 0.28, 0.44], stone);
  front.box([503, 812], [1092, 1222], 0.07, 0x2b2d2f);
  front.shop([508, 580], [1126, 1218], 0, { mullions: 2 });
  front.shop([586, 726], [1126, 1218], 0, { mullions: 3 });
  front.shop([732, 806], [1126, 1218], 0, { mullions: 2 });
  drawAwning(front, [512, 800], [1092, 1118], 1.5, ['#b94a44', '#efe6da']);
  front.sign({ text: 'Kiosk-Shop', color: '#f2c230', font: ARIAL, board: '#22272b' }, [657, 1077], 0.8, 0.14);
  drawDormers(front, [[577, 663, 744], 26], [640, 682]);
  finishFront(front);
}

/** Nr. 12: Schwarzer Adler */
export function drawNr12(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr12',
    line: [-122.1, -196.4, -117.9, -199.6],
    base: -1.5,
    eave: 14.2,
    photo: [1007, 1175, 1213, 712],
  });
  const stone = 0x9fa9a3;
  drawRows(front, [[1044, 1096, 1145], 29], stone, [
    [740, 780],
    [822, 865, 1],
    [912, 955],
    [1000, 1034],
  ]);
  front.band([865, 870], 0.1, stone);
  front.band([956, 960], 0.1, stone);
  front.band([710, 722], 0.7, stone);
  for (let i = 0; i < 9; i++)
    front.part([(i / 8 - 0.5) * front.length * 0.95, front.up(728), 0.2], [0.16, 0.26, 0.4], stone);
  front.box([1009, 1173], [1072, 1213], 0.07, 0xd8dad6);
  front.shop([1014, 1168], [1110, 1206], 4, { mullions: 3 });
  drawAwning(front, [1010, 1172], [1076, 1102], 1.4, ['#cfc8b8', '#e2dccf']);
  front.sign(
    { text: 'DOPPELGÄNGER', color: '#f2efe6', font: ARIAL, board: '#1f2224' },
    [1091, 1122],
    0.42,
    0.17,
  );
  front.sign(
    { text: 'Schwarzer Adler', color: '#6a7470', font: 'bold 54px Georgia' },
    [1091, 1057],
    0.8,
    0.1,
  );
  drawDormers(front, [[1065, 1127], 24], [668, 698]);
  finishFront(front);
}

/** Nr. 10: green house, Conditorei Pfund */
export function drawNr10(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr10',
    line: [-118, -199.6, -113.4, -202.8],
    base: -1.7,
    eave: 13,
    photo: [1497, 1683, 1215, 728],
  });
  const stone = 0xd5ddd0;
  drawRows(front, [[1559, 1630], 35], stone, [
    [752, 795],
    [840, 880, 1],
    [924, 966, 1],
  ]);
  drawWindows(front, [[1538, 1593, 1648], 31], [1015, 1063], stone);
  front.band([726, 740], 0.6, 0x8d938c);
  front.band([1003, 1007], 0.12, stone);
  front.box([1499, 1681], [1082, 1215], 0.07, 0x3a4742);
  front.shop([1505, 1620], [1122, 1208], 1, { mullions: 3, color: 0x2c3633 });
  front.shop([1626, 1676], [1122, 1212], 1, { color: 0x2c3633 });
  drawAwning(front, [1500, 1682], [1086, 1114], 1.5, ['#4f7f68', '#e6e8dc']);
  front.sign({ text: 'Conditorei', color: '#6f8273', font: 'bold 50px Georgia' }, [1560, 988], 0.62, 0.06);
  front.sign({ text: 'Pfund', color: '#6f8273', font: 'bold 50px Georgia' }, [1642, 988], 0.62, 0.06);
  front.part([front.across(1604), front.up(984), 0.05], [0.5, 0.75, 0.06], 0xb0603f);
  drawDormers(front, [[1558, 1629], 26], [668, 706]);
  finishFront(front);
}
