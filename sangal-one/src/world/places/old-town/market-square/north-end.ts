import type { FaceLine } from './market-face';
import { finishFront } from './front-finish';
import { PhotoFront, type Photo } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { drawAwning, evenly } from './photo-trim';
import { drawDormers, drawWindows } from './photo-windows';

const FRAME = 0xd6d2c2;
const TRIM = 0xbcb7a6;

interface GridHouse {
  line: FaceLine;
  photo: Photo;
  bays: number;
  /** The western one with its shops of House of Jeans */
  isWest: boolean;
  rows: [number, number][];
}

const GRID_HOUSES: GridHouse[] = [
  {
    line: [-113.4, -202.8, -103.8, -208.9],
    photo: [35, 378, 580, 52],
    bays: 6,
    isWest: true,
    rows: [
      [72, 124],
      [160, 211],
      [247, 297],
      [335, 382],
      [420, 468],
    ],
  },
  {
    line: [-103.8, -209, -89.2, -216.7],
    photo: [495, 905, 495, 50],
    bays: 9,
    isWest: false,
    rows: [
      [62, 105],
      [137, 180],
      [207, 250],
      [280, 322],
      [350, 397],
    ],
  },
];

function drawGrid(front: PhotoFront, { photo, bays, isWest, rows }: GridHouse): void {
  const [left, right, , eave] = photo;
  const spacing = (right - left) / bays;
  for (const [top, bottom] of rows) {
    const centres = evenly(left + spacing / 2, right - spacing / 2, bays);
    drawWindows(front, [centres, spacing * 0.7], [top, bottom], TRIM, { bars: 1, out: 0.05 });
    front.band([bottom + 4, bottom + 9], 0.14, TRIM);
  }
  for (let i = 0; i <= bays; i++) {
    const column = left + i * spacing;
    front.box([column - 3.5, column + 3.5], [eave + 6, isWest ? 480 : 400], 0.24, FRAME);
  }
  front.part([0, front.height + 0.18, 1], [front.length + (isWest ? 0.2 : 0.9), 0.3, 2.6], 0xcfccc0);
  front.part([0, front.height + 0.02, 1.05], [front.length, 0.05, 2.4], 0xe4e1d6);
  front.band(isWest ? [480, 512] : [402, 428], 0.26, FRAME);
}

function drawGridShops(front: PhotoFront, { photo, isWest }: GridHouse): void {
  const [left, right] = photo;
  const rows: [number, number] = isWest ? [512, 578] : [430, 494];
  const count = isWest ? 2 : 3;
  const width = (right - left) / count;
  for (let i = 0; i < count; i++) {
    const start = left + i * width;
    const end = start + width;
    front.shop([start + 6, end - 6], rows, 1, { mullions: isWest ? 4 : 3 });
    front.box([start - 5, start + 5], rows, 0.3, FRAME);
    if (isWest) {
      drawAwning(front, [start + 8, end - 8], [512, 530], 1.5, ['#3d63a8', '#e8ebef']);
      front.sign({ text: 'HOUSE OF JEANS', color: '#2f55a8' }, [(start + end) / 2, 500], 0.74, 0.3);
    } else drawAwning(front, [start + 8, end - 8], [430, 442], 1.1, ['#d9d4c8']);
  }
  front.box([right - 5, right], rows, 0.3, FRAME);
  if (!isWest) front.sign({ text: 'MARKTPLATZ 4', color: '#4b4e50' }, [left + width / 2, 421], 0.7, 0.3);
}

/** Nr. 4: commercial house with a concrete grid and a roof that reaches far out */
export function drawNr4(kit: PhotoKit): void {
  for (const house of GRID_HOUSES) {
    const front = new PhotoFront(kit, { ...house, base: -2.1, eave: 15.75, look: 'nr4' });
    drawGrid(front, house);
    drawGridShops(front, house);
    finishFront(front);
  }
}

const OPTICIAN_WALL = 0xa9a79f;

function drawStreetSide(front: PhotoFront): void {
  const windows: [number, number][] = [
    [1059, 50],
    [1144, 80],
    [1245, 82],
    [1331, 50],
  ];
  for (const [top, bottom] of [
    [137, 187],
    [247, 300],
    [361, 418],
  ] as const)
    for (const [column, width] of windows)
      drawWindows(front, [[column], width], [top, bottom], OPTICIAN_WALL, {
        bars: width > 60 ? 3 : 1,
        flowers: top < 300,
      });
  front.part([0, front.height + 0.02, 0.4], [front.length + 0.4, 0.3, 1.1], 0xd7d6d0);
  front.box([1010, 1400], [466, 580], 0.09, 0x9b9c99);
  front.shop([1016, 1104], [498, 550], 5, { mullions: 2 });
  front.shop([1110, 1172], [500, 578], 5, { mullions: 2 });
  front.shop([1180, 1356], [498, 550], 5, { mullions: 3 });
  drawAwning(front, [1065, 1215], [472, 490], 1.5, ['#2c3f9a']);
  drawAwning(front, [1225, 1360], [472, 490], 1.5, ['#2c3f9a']);
  front.sign({ text: 'RYSER OPTIK', color: '#3a6fc4' }, [1085, 456], 0.82, 0.14);
  front.sign({ text: 'KONTAKTLINSEN', color: '#5d9be0' }, [1290, 456], 0.78, 0.14);
  drawDormers(front, [[1205, 1311], 40], [45, 86], 0xbfc0bc);
}

/** Metzgergasse 2: Ryser Optik, white with geraniums */
export function drawRyser(kit: PhotoKit): void {
  const street = new PhotoFront(kit, {
    look: 'ryser',
    line: [-80.7, -223, -75.1, -230.5],
    base: -2.6,
    eave: 9.15,
    photo: [1010, 1400, 580, 112],
  });
  drawStreetSide(street);
  finishFront(street);
  const side = new PhotoFront(kit, {
    look: 'ryser',
    line: [-95.9, -237.5, -80.8, -222.9],
    base: -2.6,
    eave: 9.15,
    photo: [0, 870, 468, 0],
  });
  const centres = evenly(45, 825, 10);
  for (const [top, bottom] of [
    [26, 76],
    [136, 189],
    [250, 306],
  ] as const)
    drawWindows(side, [centres, 58], [top, bottom], OPTICIAN_WALL, { bars: 1, flowers: top < 200 });
  side.box([0, 870], [354, 468], 0.09, 0x9b9c99);
  for (let i = 0; i < 6; i++) side.shop([20 + i * 142, 140 + i * 142], [386, 440], 5, { mullions: 2 });
  side.sign({ text: 'RYSER OPTIK', color: '#3a6fc4' }, [620, 345], 1, 0.14);
  side.part([0, side.height + 0.02, 0.4], [side.length, 0.3, 1.1], 0xd7d6d0);
  finishFront(side);
}
