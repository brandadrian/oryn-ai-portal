import { finishFront } from './front-finish';
import { PhotoFront } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { drawAwning, drawGable } from './photo-trim';
import { drawRailing, drawWindows } from './photo-windows';

const STONE = 0x9fa093;
const TRIM = 0x8d8f83;

function drawLoggias(front: PhotoFront): void {
  for (const column of [1548, 1650, 1749])
    drawWindows(front, [[column], 70], [215, 268], TRIM, { bars: 3, out: 0.05 });
  for (const column of [1548, 1749]) {
    drawWindows(front, [[column], 70], [304, 376], TRIM, { bars: 3, out: 0.05 });
    drawWindows(front, [[column], 70], [396, 449], TRIM, { bars: 3, out: 0.05 });
    drawRailing(front, [column - 40, column + 40], [350, 378], 0.95);
  }
  for (const column of [1498, 1600, 1700, 1805]) {
    front.box([column - 9, column + 9], [200, 470], 0.16, STONE);
    front.box([column - 13, column + 13], [203, 228], 0.26, TRIM);
  }
}

function drawOriel(front: PhotoFront): void {
  const { batch } = front.kit.site;
  front.box([1615, 1687], [285, 470], 0.95, 0xb0b1a5);
  for (const [top, bottom] of [
    [295, 346],
    [392, 441],
  ] as const) {
    drawWindows(front, [[1651], 46], [top, bottom], TRIM, { bars: 1, out: 0.98 });
    for (const side of [-1, 1]) {
      const along = front.across(1651) + side * ((36 * front.length) / 333 + 0.03);
      const at = front.at(along, front.up((top + bottom) / 2), 0.5);
      batch.part(
        'pane',
        at,
        [0.6, front.up(top) - front.up(bottom), 1],
        [front.face.turn + (side * Math.PI) / 2, 0],
        0xdfe6ea,
      );
    }
  }
  front.box([1628, 1674], [352, 384], 1, TRIM);
  front.box([1622, 1680], [455, 475], 0.8, TRIM);
  drawRailing(front, [1615, 1687], [252, 284], 0.98);
}

function drawTop(front: PhotoFront): void {
  const { arches, bodies, glass, city } = front.kit.site;
  front.band([163, 178], 0.55, TRIM);
  front.band([182, 188], 0.2, STONE);
  drawWindows(front, [[1648], 66], [120, 158], TRIM, { bars: 2, out: 0.06 });
  for (const column of [1546, 1749]) {
    front.sheet(arches.pane([1.15, 1, 1.95]), glass.gloom, [front.across(column), front.up(158), 0.05]);
    front.lump(
      arches.ring([1.15, 1, 1.95], 0.16, 0.1),
      [front.across(column), front.up(158), 0.04],
      [1, 1, 1],
      STONE,
    );
    drawWindows(front, [[column], 44], [136, 156], TRIM, { out: 0.07 });
  }
  front.band([94, 102], 0.4, TRIM);
  drawGable(front, [1590, 1708], [45, 94], [TRIM, city.wallOf('311073801:-149')], 0.3);
  front.lump(bodies.ring, [0, front.up(72), 0.35], [0.8, 0.9, 0.6], STONE);
}

/** Nr. 18: Frischknecht, green-grey stone with an oriel and loggias */
export function drawNr18(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    look: 'nr18',
    line: [-144.7, -181.3, -135.1, -187.8],
    base: -0.7,
    eave: 16.4,
    photo: [1485, 1818, 590, 96],
  });
  drawLoggias(front);
  drawOriel(front);
  drawTop(front);
  front.box([1485, 1818], [526, 590], 0.08, 0xd9c3ad);
  for (const column of [1548, 1650, 1751])
    front.shop([column - 32, column + 32], [528, 566], 4, { color: 0x8b8578 });
  drawAwning(front, [1487, 1816], [484, 520], 1.4, ['#e7e0d3']);
  front.sign({ text: 'FRISCHKNECHT', color: '#2b3236' }, [1744, 471], 0.72, 0.2);
  front.sign({ text: 'IWC', color: '#2b3236' }, [1508, 471], 0.7, 0.2);
  finishFront(front);
}
