import { PhotoFront } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { drawAwning } from './photo-trim';
import { drawDormers, drawWindows } from './photo-windows';

/** Marktgasse 3: Rietmann */
export function drawRietmann(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [-51.9, -168.15, -50, -158.45],
    base: -2.6,
    eave: 12.45,
    photo: [508, 880, 588, 62],
  });
  const stone = 0xbdb9ad;
  const columns = [551, 622, 692, 762, 830];
  for (const rows of [
    [145, 192],
    [254, 301],
    [357, 410],
  ] as const)
    drawWindows(front, [columns, 31], rows, stone, { hood: 1 });
  front.band([60, 76], 0.75, stone);
  for (let i = 0; i < 22; i++)
    front.part([(i / 21 - 0.5) * front.length * 0.97, front.up(84), 0.25], [0.18, 0.45, 0.5], stone);
  front.box([508, 880], [448, 588], 0.07, 0xd9d6cc);
  front.box([515, 866], [452, 466], 0.16, 0x4e8a68);
  front.sign({ text: 'RIETMANN', color: '#ffffff' }, [690, 459], 0.55, 0.19);
  front.shop([535, 580], [508, 584], 2);
  front.shop([596, 790], [508, 586], 2, { mullions: 4 });
  front.shop([806, 838], [508, 586], 5, { color: 0x7a5a34 });
  drawAwning(front, [520, 868], [468, 498], 1.7, ['#3f7d5c', '#eef0e6']);
  drawDormers(front, [[588, 690, 790], 46], [30, 52], 0x3f4143);
}
