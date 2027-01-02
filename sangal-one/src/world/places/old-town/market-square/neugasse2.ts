import { PhotoFront, type Pixels } from './photo-front';
import { drawSign, type PhotoKit } from './photo-kit';
import { evenly } from './photo-trim';
import { drawWindows } from './photo-windows';

const STONE = 0xb3b2a8;
const TRIM = 0xb9b6a9;
const ROUND_FONT = 'bold 58px Arial';
const PLATE = { color: '#63665f', font: ROUND_FONT };

/** Round glass oriel on the first floor */
function drawOriel(front: PhotoFront): void {
  const { glass, bodies } = front.kit.site;
  front.box([1642, 1932], [822, 880], 1.3, 0x2c3438);
  front.face.quad(
    glass.arch,
    [front.across(1648), front.across(1926)],
    [front.up(878), front.up(824)],
    1.33,
    [5, 1],
  );
  for (let i = 0; i <= 5; i++)
    front.part([front.across(1646 + i * 56), front.up(851), 1.32], [0.16, 2.9, 0.14], 0x7a4e38);
  for (const column of [1642, 1932])
    front.lump(bodies.cylinder, [front.across(column), front.up(851), 0.65], [1.3, 2.9, 1.3], 0x35424a);
  front.box([1636, 1938], [808, 823], 1.4, 0xa9c0b8);
  front.box([1636, 1938], [879, 906], 1.4, 0xb7b19f);
  for (const column of [1636, 1938])
    for (const [top, bottom, color] of [
      [808, 823, 0xa9c0b8],
      [879, 906, 0xb7b19f],
    ] as const) {
      const at = [front.across(column), front.up((top + bottom) / 2), 0.7] as const;
      front.lump(bodies.cylinder, at, [1.4, front.up(top) - front.up(bottom), 1.4], color);
    }
}

interface Storey {
  columns: number[];
  width: number;
  band: number;
}

function drawStorey(front: PhotoFront, rows: Pixels, { columns, width, band }: Storey): void {
  drawWindows(front, [columns, width], rows, STONE, { bars: 1, out: 0.07 });
  front.band([rows[1] + 3, rows[1] + 6], band, STONE);
}

function drawMarketFront(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [-109.85, -146, -126, -133.05],
    base: -1.5,
    eave: 17.7,
    photo: [1480, 1950, 1015, 620],
  });
  for (const [top, bottom] of [
    [655, 684],
    [713, 744],
    [773, 802],
  ] as const) {
    front.box([1498, 1932], [top - 3, bottom + 3], 0.05, TRIM);
    drawStorey(front, [top, bottom], { columns: evenly(1511, 1919, 12), width: 21, band: 0.2 });
  }
  front.box([1496, 1606], [842, 883], 0.05, TRIM);
  drawWindows(front, [[1511, 1551, 1590], 21], [845, 880], STONE, { bars: 1, out: 0.07 });
  front.sign({ text: 'RESTAURANT MARKTPLATZ', ...PLATE }, [1770, 757], 1.1, 0.1);
  front.part([0, front.height + 0.1, 0.5], [front.length + 0.6, 0.3, 1.4], 0xdedcd2);
  drawOriel(front);
  front.sign(
    { text: 'Schützengarten-Bier', color: '#f6f3ea', font: 'italic bold 56px Georgia' },
    [1795, 892],
    1.35,
    1.45,
  );
  front.box([1480, 1950], [906, 1015], 0.06, 0xa8a69b);
  front.box([1490, 1588], [914, 1015], 0.08, 0x25282a);
  front.shop([1592, 1664], [930, 1012], 3, { mullions: 2 });
  front.shop([1676, 1910], [914, 985], 3, { mullions: 6 });
  front.part([front.across(1626), front.up(922), 0.5], [2.6, 0.45, 0.9], 0x3a2f28);
  drawSign(
    kit,
    front.face,
    { text: 'MARKTPLATZ', color: '#e8d49a' },
    [front.across(1626), front.up(922), 0.97],
    0.42,
  );
}

function drawSideFront(kit: PhotoKit): void {
  const side = new PhotoFront(kit, {
    line: [-115.3, -120.45, -101.65, -131.35],
    base: -2.1,
    eave: 16.7,
    photo: [992, 1462, 440, 18],
  });
  for (const [top, bottom] of [
    [50, 83],
    [115, 149],
    [180, 214],
    [262, 299],
  ] as const) {
    side.box([1020, 1436], [top - 3, bottom + 3], 0.05, TRIM);
    drawStorey(side, [top, bottom], { columns: evenly(1038, 1415, 10), width: 25, band: 0.16 });
  }
  side.box([992, 1462], [304, 440], 0.06, 0xb7b5ab);
  side.sign({ text: 'RESTAURANT MARKTPLATZ', ...PLATE }, [1228, 241], 1.5, 0.1);
  side.sign({ text: 'SCHÜTZENGARTENBIER', ...PLATE }, [1146, 318], 1.1, 0.12);
  for (const columns of [
    [1062, 1142],
    [1155, 1232],
    [1246, 1322],
  ] as const)
    side.shop(columns, [340, 396], 3, { mullions: 4 });
  side.box([1350, 1452], [338, 440], 0.08, 0x25282a);
  side.shop([1008, 1048], [345, 436], 3);
}

/** Neugasse 2: Restaurant Marktplatz with a round glass oriel */
export function drawNeugasse2(kit: PhotoKit): void {
  drawMarketFront(kit);
  drawSideFront(kit);
}
