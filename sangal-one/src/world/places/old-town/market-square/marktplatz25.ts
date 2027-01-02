import type { FaceLine } from './market-face';
import { PhotoFront, type Photo, type Pixels } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { evenly } from './photo-trim';
import { drawWindows } from './photo-windows';

const STONE = 0xd9d5c8;

interface Wing {
  line: FaceLine;
  base: number;
  photo: Photo;
  bays: number;
  /** Pixel rows of windows, red panels, bands and shops */
  windows: [Pixels, Pixels];
  panels: [Pixels, Pixels];
  bands: number[];
  shopRows: Pixels;
  /** Foot of the piers */
  pierFoot: number;
  /** Picture and mullions of each shop */
  looks: number[];
  mullions: number;
}

const WINGS: Wing[] = [
  {
    line: [-165.3, -157.4, -191.6, -155.6],
    base: 0.25,
    photo: [520, 970, 802, 640],
    bays: 14,
    windows: [
      [648, 678],
      [698, 730],
    ],
    panels: [
      [683, 691],
      [735, 742],
    ],
    bands: [641, 694, 750],
    shopRows: [752, 801],
    pierFoot: 750,
    looks: [5, 3, 3, 3, 0, 5, 5],
    mullions: 2,
  },
  {
    line: [-163, -145.8, -165, -157.42],
    base: 0.25,
    photo: [65, 432, 975, 655],
    bays: 6,
    windows: [
      [675, 728],
      [766, 824],
    ],
    panels: [
      [736, 751],
      [833, 849],
    ],
    bands: [659, 757, 858],
    shopRows: [866, 974],
    pierFoot: 860,
    looks: [3, 3],
    mullions: 3,
  },
];

function drawUpper(front: PhotoFront, { photo, bays, windows, panels, bands, pierFoot }: Wing): void {
  const [left, right, , eave] = photo;
  const spacing = (right - left) / bays;
  for (let i = 0; i < 2; i++) {
    const rows = windows[i === 0 ? 0 : 1];
    const centres = evenly(left + spacing / 2, right - spacing / 2, bays);
    drawWindows(front, [centres, spacing * 0.8], rows, 0x3c4043, {
      bars: 0,
      sash: 0x2f3437,
      out: 0.02,
      glass: 0xc4d0d6,
    });
    for (let j = 0; j < bays; j++)
      front.box(
        [left + j * spacing + spacing * 0.09, left + j * spacing + spacing * 0.91],
        panels[i === 0 ? 0 : 1],
        0.04,
        0x7c2a28,
      );
  }
  for (let j = 0; j <= bays; j++)
    front.box(
      [left + j * spacing - spacing * 0.07, left + j * spacing + spacing * 0.07],
      [eave + 2, pierFoot],
      0.14,
      STONE,
    );
  for (const row of bands) front.band([row - 2, row + 2], 0.17, STONE);
  front.part([0, front.height + 0.12, 0.7], [front.length + 2.6, 0.26, 3.6], 0xdfdcd2);
  front.part([0, front.height + 0.28, 0.7], [front.length + 2.7, 0.08, 3.7], 0x6d7274);
}

function drawPassage(front: PhotoFront, { photo, shopRows, looks, mullions }: Wing): void {
  const [left, right] = photo;
  const count = looks.length;
  looks.forEach((look, j) => {
    const start = left + (j * (right - left)) / count;
    const end = start + (right - left) / count;
    front.shop([start + 4, end - 4], shopRows, look, { mullions });
    front.box([start - 4, start + 4], shopRows, 0.3, STONE);
  });
  front.box([right - 4, right], shopRows, 0.3, STONE);
}

/** Marktplatz 25: stone grid with red panels, passage on piers */
export function drawMarktplatz25(kit: PhotoKit): void {
  for (const wing of WINGS) {
    const front = new PhotoFront(kit, { line: wing.line, base: wing.base, eave: 10.75, photo: wing.photo });
    drawUpper(front, wing);
    drawPassage(front, wing);
  }
}
