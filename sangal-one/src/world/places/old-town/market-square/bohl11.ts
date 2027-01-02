import { PhotoFront } from './photo-front';
import { ARIAL, GEORGIA, type PhotoKit } from './photo-kit';
import { drawAwning, evenly } from './photo-trim';
import { drawDormers, drawWindows } from './photo-windows';

const WHITE = 0xf0efe9;

function drawGrid(front: PhotoFront): void {
  for (const [top, bottom] of [
    [58, 101],
    [118, 166],
    [184, 235],
  ] as const)
    for (const column of evenly(73, 406, 5)) {
      drawWindows(front, [[column], 72], [top, bottom], 0x9fb0b4, {
        bars: 0,
        sash: 0xf7f7f3,
        out: 0.02,
        glass: 0xb5cdd6,
      });
      front.box([column + 12, column + 14], [top, bottom], 0.1, 0x7c8f95);
    }
  for (let i = 0; i < 6; i++) {
    const column = 32 + i * 82.6;
    front.box([column - 4, column + 4], [46, 238], 0.2, WHITE);
  }
  for (const row of [52, 110, 176, 242]) front.band([row - 4, row + 4], 0.22, WHITE);
  front.part([0, front.height + 0.12, 0.7], [front.length + 1.6, 0.3, 3], 0xd9d8d1);
  front.part([0, front.height + 0.3, 0.7], [front.length + 1.7, 0.08, 3.1], 0x6e7376);
}

/** Bohl 11: Holy Cow!, white grid */
export function drawBohl11(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [20.8, -224.6, 38.2, -225.3],
    base: -2.8,
    eave: 10.2,
    photo: [28, 450, 318, 45],
  });
  drawGrid(front);
  front.box([28, 450], [266, 318], 0.06, 0x3c4245);
  front.shop([32, 120], [268, 315], 3, { mullions: 2 });
  front.shop([124, 190], [268, 317], 3, { mullions: 3 });
  front.shop([194, 290], [268, 315], 3, { mullions: 2 });
  front.shop([294, 446], [268, 315], 5, { mullions: 3 });
  drawAwning(front, [30, 300], [246, 258], 2, ['#3f4447']);
  front.sign({ text: 'HOLY COW!', color: '#e8b62c', font: ARIAL, board: '#1f2224' }, [110, 252], 1.05, 2.05);
  front.sign(
    { text: 'GOURMET BURGERS', color: '#f2eee0', font: ARIAL, board: '#3f4447' },
    [262, 252],
    0.7,
    2.05,
  );
}

/** Schwertgasse 1 */
export function drawSchwertgasse1(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [38.5, -232.2, 49.6, -233.4],
    base: -2.85,
    eave: 10.6,
    photo: [520, 945, 565, 82],
  });
  const stone = 0xa9aaa8;
  for (const rows of [
    [108, 157],
    [200, 250],
    [303, 349],
    [391, 436],
  ] as const)
    drawWindows(front, [[585, 666, 799, 880], 44], rows, stone, { shutters: 0xa4a6a8 });
  front.band([80, 92], 0.7, 0x6b6560);
  front.box([520, 945], [446, 565], 0.07, 0xb9b8b2);
  for (const columns of [
    [556, 606],
    [646, 716],
    [748, 820],
    [862, 906],
  ] as const)
    front.shop(columns, [470, 562], 3, { mullions: 2 });
  front.sign(
    { text: 'OSTERIA SAN GALLO', color: '#f1ead9', font: GEORGIA, board: '#3b3f43' },
    [732, 454],
    0.85,
    0.14,
  );
  drawDormers(front, [[585, 662, 788, 864], 26], [34, 64]);
}
