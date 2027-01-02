import { MarketFace, type FaceLine } from './market-face';
import { PhotoFront, type Photo } from './photo-front';
import { ARIAL, drawOnFace, GEORGIA, goldenM, type PhotoKit } from './photo-kit';
import { evenly } from './photo-trim';
import { drawWindows } from './photo-windows';

const LIGHT = 0xb9b9b0;
const STEEL = 0x34393e;
const NAVY = 0x33507e;

/** The two narrow fronts beside the glass front, west and east */
const WINGS: { line: FaceLine; photo: Photo; isWest: boolean }[] = [
  { line: [-20.1, -226.95, -14.1, -227.2], photo: [140, 303, 1800, 1172], isWest: true },
  { line: [3.1, -228.1, 9.1, -228.4], photo: [1097, 1262, 1800, 1172], isWest: false },
];

function drawWingWindows(front: PhotoFront, isWest: boolean): void {
  for (const column of isWest ? [200, 272] : [1127, 1198])
    drawWindows(front, [[column], 38], [1190, 1244], 0xa9aaa4, { bars: 0, glass: 0xc9d0d4 });
  for (const column of isWest ? [232] : [1166])
    drawWindows(front, [[column], 40], [1308, 1360], 0x4f7f84, { bars: 1, sash: 0x4f8588 });
  drawWindows(front, [[isWest ? 268 : 1131], 46], [1572, 1645], 0x4a4e52, { bars: 0 });
}

function drawWingSigns(front: PhotoFront, isWest: boolean, left: number): void {
  front.band([1246, 1251], 0.12, 0xa9aaa4);
  front.box([left, left + 164], [1648, 1800], 0.08, LIGHT);
  const middle = isWest ? 250 : 1134;
  front.sign({ text: 'MARKT', color: '#9aa3ad' }, [middle, 1449], 0.42, 0.06);
  front.sign({ text: 'AM BOHL', color: '#33507e' }, [middle, 1464], 0.62, 0.08);
  front.box([middle - 30, middle + 30], [1473, 1476], 0.08, NAVY);
  front.box([middle - 3, middle + 3], [1476, 1518], 0.08, NAVY);
}

function drawWingShop(front: PhotoFront, isWest: boolean): void {
  const { kit } = front;
  const logo = (column: number, row: number, size: [number, number], out: number): void => {
    drawOnFace(kit, front.face, goldenM(kit), [front.across(column), front.up(row), out], size);
  };
  if (isWest) {
    front.shop([244, 292], [1676, 1798], 2, { color: 0x22366e });
    logo(200, 1672, [0.95, 0.8], 0.24);
    front.part([front.across(200), front.up(1691), 0.14], [1.1, 0.3, 0.2], 0xc8201e);
    logo(268, 1686, [0.8, 0.7], 0.3);
  } else {
    front.shop([1112, 1156], [1676, 1798], 3);
    front.sign({ text: 'kult', color: '#ffffff', font: GEORGIA, board: '#22252a' }, [1134, 1664], 0.75, 0.14);
  }
}

/** Glass front over two floors, behind it the golden M */
function drawGlassFront(front: PhotoFront): void {
  const { kit } = front;
  front.box([370, 1030], [1362, 1662], 0.02, 0x1f2a33);
  front.face.quad(
    kit.site.glass.arch,
    [front.across(372), front.across(1028)],
    [front.up(1660), front.up(1366)],
    0.05,
    [6, 1],
  );
  for (let i = 0; i <= 16; i++)
    front.part(
      [front.across(370 + i * 41.25), front.up(1512), 0.16],
      [0.09, front.up(1362) - front.up(1662), 0.24],
      STEEL,
    );
  for (const row of [1364, 1415, 1465, 1521, 1575, 1615, 1640])
    front.part(
      [0, front.up(row), 0.1],
      [front.across(1030) - front.across(370), row === 1521 ? 0.18 : 0.07, 0.14],
      row > 1630 ? 0x25386e : row === 1521 ? 0xaab2b8 : STEEL,
    );
  drawOnFace(kit, front.face, goldenM(kit), [front.across(700), front.up(1448), 0.3], [2.1, 2]);
  for (const row of evenly(1188, 1350, 5))
    front.part([0, front.up(row), 0.02], [front.length, 0.03, 0.03], 0xa3a39b, 0, 'trim');
}

/** Steel canopy and the entrance */
function drawEntrance(front: PhotoFront): void {
  const { kit } = front;
  front.part([0, front.up(1672), 0.95], [front.across(1080) - front.across(320), 0.1, 1.9], 0x3b4146);
  for (let i = 0; i <= 12; i++)
    front.part([front.across(330 + i * 62), front.up(1680), 0.95], [0.08, 0.3, 1.9], 0x2c3135);
  front.box([374, 1027], [1692, 1800], 0.03, 0x24282c);
  front.shop([415, 585], [1706, 1796], 3, { mullions: 3 });
  front.shop([604, 797], [1706, 1798], 3, { mullions: 4 });
  front.shop([815, 1000], [1706, 1796], 5, { mullions: 3 });
  front.box([600, 800], [1690, 1708], 0.2, 0xc8201e);
  front.sign({ text: "McDonald's", color: '#ffffff' }, [700, 1699], 0.62, 0.22);
  for (const column of [620, 780])
    drawOnFace(kit, front.face, goldenM(kit), [front.across(column), front.up(1699), 0.22], [0.4, 0.32]);
  front.sign(
    { text: 'MIAMI LATIN CLUB', color: '#f0c060', font: ARIAL, board: '#1c1f22' },
    [905, 1699],
    0.5,
    0.12,
  );
  for (const column of [338, 1062]) front.box([column - 33, column + 33], [1672, 1800], 0.1, 0xa9a9a1);
}

/** Flying roof with its struts */
function drawRoof(kit: PhotoKit): void {
  const face = new MarketFace(kit.site, [-20.1, -226.95, 9.1, -228.4], -3.15, 'bohl9');
  const { length } = face;
  face.part([0, 16.75, 0.9], [length + 4, 0.28, 4.4], 0x8d9397);
  face.part([0, 16.5, 0.7], [length + 3, 0.2, 3.4], 0xa5abad);
  for (let i = 0; i < 14; i++)
    face.rod([(i / 13 - 0.5) * length, 15.6, 0.05], [(i / 13 - 0.5) * length, 16.5, 1.9], 0.05, 0x3a3f43);
  face.part([-1, 17.5, -3], [15, 1.3, 5], 0x7b8286);
  face.part([-1, 17.5, -0.48], [14, 0.7, 1], 0x8fa0ab, 0, 'pane');
}

/** Bohl 9: market at the Bohl with McDonald's */
export function drawBohl9(kit: PhotoKit): void {
  for (const { line, photo, isWest } of WINGS) {
    const front = new PhotoFront(kit, { line, base: -3.15, eave: 13.2, photo });
    drawWingWindows(front, isWest);
    drawWingSigns(front, isWest, isWest ? 140 : 1097);
    drawWingShop(front, isWest);
  }
  const front = new PhotoFront(kit, {
    line: [-13, -225.3, 2.4, -226.1],
    base: -3.1,
    eave: 9.9,
    photo: [303, 1097, 1800, 1185],
  });
  front.band([1185, 1190], 0.2, 0xd9dad4);
  for (const column of evenly(414, 987, 8))
    drawWindows(front, [[column], 48], [1246, 1302], 0xdfe0da, { bars: 0, sash: 0xe9e9e4, glass: 0xaeb8c0 });
  drawGlassFront(front);
  drawEntrance(front);
  drawRoof(kit);
}
