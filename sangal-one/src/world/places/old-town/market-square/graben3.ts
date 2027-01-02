import { PhotoFront } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { evenly } from './photo-trim';
import { drawWindows } from './photo-windows';

const STONE = 0xdcd9ce;
const BAYS = 21;
const SPACING = 480 / BAYS;

function drawFloors(front: PhotoFront): void {
  for (const [top, bottom] of [
    [65, 86],
    [97, 118],
    [128, 149],
    [160, 181],
  ] as const) {
    const centres = evenly(990 + SPACING / 2, 1470 - SPACING / 2, BAYS);
    drawWindows(front, [centres, SPACING * 0.72], [top, bottom], 0x8d8f8c, {
      bars: 0,
      sash: 0x565d62,
      out: 0.02,
      glass: 0xb4cad6,
    });
    front.box([990, 1470], [bottom + 2, bottom + 5], 0.06, 0x6a7278);
    front.band([bottom + 6, bottom + 10], 0.16, STONE);
  }
  for (let i = 0; i <= BAYS; i++)
    front.box([990 + i * SPACING - 2, 990 + i * SPACING + 2], [60, 187], 0.2, STONE);
}

/** Unterer Graben 3: office block of Helvetia with a stone grid and a set-back top floor */
export function drawHelvetia(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [-161.9, -103.8, -181.3, -140.3],
    base: 0.8,
    eave: 20.4,
    photo: [990, 1470, 237, 38],
  });
  drawFloors(front);
  front.band([54, 61], 0.3, STONE);
  front.box([990, 1470], [41, 54], 0.04, 0x3d4448);
  for (let i = 0; i <= 10; i++) front.box([990 + i * 48 - 1, 990 + i * 48 + 1], [41, 54], 0.2, STONE);
  front.part([0, front.height + 0.15, 0.9], [front.length + 2, 0.3, 3], 0xdfdcd2);
  front.box([990, 1470], [187, 237], 0.06, 0xc9c6bb);
  drawWindows(front, [evenly(1014, 1446, 10), 38], [197, 235], 0x3c4043, {
    bars: 2,
    sash: 0x2f3437,
    out: 0.07,
    glass: 0xb4cad6,
  });
  front.sign({ text: 'helvetia', color: '#2b3a66' }, [1230, 192.5], 0.6, 0.2);
}
