import { PhotoFront, type Pixels } from './photo-front';
import type { PhotoKit } from './photo-kit';
import { drawWindows } from './photo-windows';

const RED = 0x8e2230;
const ICE = 0xa9c4cc;
const GLAZING = 0x8fa9b0;
const LAEDERACH = { text: 'Läderach', color: '#e0b56a', font: 'bold 54px Georgia' };
const GRILL = { text: '90°', color: '#e02a2a', font: 'italic bold 64px Georgia' };

/** One storey of the glass box: a ribbon window with red and dark strips */
function drawRibbon(front: PhotoFront, [left, right]: Pixels, [top, bottom]: Pixels): void {
  const count = Math.round((front.across(right) - front.across(left)) / 1.25);
  drawWindows(front, [[(left + right) / 2], right - left], [top, bottom - 12], RED, {
    bars: count - 1,
    sash: 0x3d4f58,
    out: 0.02,
    glass: 0xa8bccb,
  });
  front.box([left, right], [bottom - 6, bottom], 0.2, RED);
  front.box([left, right], [bottom - 12, bottom - 6], 0.08, 0x3d4f58);
  front.box([left, right], [top - 3, top], 0.14, 0x55343a);
}

function drawFlatRoof(front: PhotoFront): void {
  front.part([0, front.height + 0.15, 0.8], [front.length + 2, 0.3, 3.4], 0xc9c8c0);
  front.part([0, front.height + 0.33, 0.8], [front.length + 2.1, 0.08, 3.5], 0x6d7274);
}

function drawRestaurant(front: PhotoFront): void {
  const { arch } = front.kit.site.glass;
  const { length } = front;
  front.box([1495, 1892], [892, 1004], 0.5, 0x5f7f88);
  front.face.quad(arch, [-length / 2, length / 2], [front.up(1002), front.up(894)], 0.53, [3, 1]);
  for (let i = 0; i <= 10; i++)
    front.part(
      [(i / 10 - 0.5) * length, front.up(948), 0.52],
      [0.05, front.up(892) - front.up(1004), 0.1],
      GLAZING,
    );
  for (const row of [893, 940, 965, 1003])
    front.part([0, front.up(row), 0.52], [length, 0.07, 0.12], GLAZING);
  front.sign(GRILL, [1566, 980], 1.5, 0.62);
  front.sign(LAEDERACH, [1845, 968], 1.25, 0.62);
}

function drawMainFront(kit: PhotoKit): void {
  const front = new PhotoFront(kit, {
    line: [-40.8, -190.15, -53.4, -188.05],
    base: -2.9,
    eave: 12.5,
    photo: [1495, 1892, 1120, 636],
  });
  for (const rows of [
    [652, 698],
    [730, 776],
    [813, 860],
  ] as const)
    drawRibbon(front, [1512, 1886], rows);
  drawFlatRoof(front);
  drawRestaurant(front);
  front.shop([1500, 1660], [1008, 1118], 3, { mullions: 3 });
  front.shop([1672, 1760], [1008, 1118], 2, { mullions: 2 });
  front.shop([1766, 1888], [1008, 1118], 2, { mullions: 2 });
  for (const column of [1664, 1760, 1890])
    front.lump(
      kit.site.bodies.cylinder,
      [front.across(column), front.up(1062), 0.3],
      [0.3, 3.6, 0.3],
      0xa8884f,
    );
}

function drawSideShops(side: PhotoFront): void {
  const { bodies, glass } = side.kit.site;
  side.shop([56, 330], [290, 332], 3, { mullions: 7, color: 0x6a5a44 });
  for (const column of [85, 125, 198, 235, 298])
    side.lump(bodies.cylinder, [side.across(column), side.up(311), 0.24], [0.28, 1.9, 0.28], 0xe4ddca);
  side.box([50, 334], [333, 368], 0.45, 0x7f9fa6);
  side.face.quad(
    glass.arch,
    [side.across(50), side.across(334)],
    [side.up(367), side.up(334)],
    0.48,
    [4, 0.5],
  );
  side.sign(LAEDERACH, [98, 350], 1.25, 0.56);
  side.sign(GRILL, [262, 350], 1.4, 0.56);
  drawWindows(side, [[192], 278], [372, 424], 0x5f6f74, { bars: 7, sash: 0x6f868c, glass: ICE });
  drawWindows(side, [[404], 108], [290, 330], 0x5f6f74, { bars: 0, sash: 0x7c9096, glass: ICE });
  side.box([350, 460], [333, 368], 0.3, 0x7f9fa6);
  side.shop([364, 458], [372, 428], 1, { mullions: 2 });
  side.sign({ text: 'Leu Boutique', color: '#f4f1e8' }, [405, 350], 0.8, 0.34);
}

function drawSide(kit: PhotoKit): void {
  const side = new PhotoFront(kit, {
    line: [-55.1, -186, -51.95, -168.15],
    base: -2.75,
    eave: 12.9,
    photo: [45, 482, 432, 70],
  });
  for (const [top, bottom] of [
    [88, 123],
    [153, 190],
    [222, 259],
  ] as const) {
    drawRibbon(side, [53, 333], [top + 2, bottom]);
    drawRibbon(side, [352, 458], [top + 2, bottom]);
  }
  drawFlatRoof(side);
  drawSideShops(side);
}

/** Bohl 2: Läderach and the restaurant 90°, a glass box with red ribbons */
export function drawBohl2(kit: PhotoKit): void {
  drawMainFront(kit);
  drawSide(kit);
}
