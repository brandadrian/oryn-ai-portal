import type { Picture } from '../../building-kit/picture-area';
import { drawPicture } from '../../building-kit/picture-area';
import type { WallSpot } from '../../building-kit/masonry/mason';
import type { Span } from '../../building-kit/masonry/wall-surface';
import { colorNumber } from '../../building-kit/wall-frame';
import type { Front } from './front';

/** The glass of the shops lies this far behind the front of the first floor */
export const SHOP_GLASS_M = 0.6;
const ROOM_M = 0.85;
const PLINTH_M = 0.25;
const DOOR_SILL_M = 0.04;
const PIER_M = 0.2;
const FRAME_M = 0.07;
const LAMP = 0xfff0cf;
const STEEL = 0xc9ced0;
const FOUNDATION_M = 1;

export interface ShopSpace {
  along: Span;
  /** From the pavement to the underside of the sign */
  up: Span;
  /** Upper end of the strip with the sign */
  head: number;
  bays: number;
  /** Number of the bay with the door, -1 for none */
  doorBay: number;
  goods: Picture;
}

const LAST = (front: Front, place: number): boolean => place > front.length - 0.01;

/** Display behind the glass: goods at the back, a floor and a ceiling */
function drawDisplay(front: Front, along: Span, [bottom, top]: Span, goods: Picture): void {
  const { mason, site } = front;
  const back = -SHOP_GLASS_M - ROOM_M;
  const spots: WallSpot[] = [
    [along[0], bottom, back],
    [along[1], bottom, back],
    [along[1], top, back],
    [along[0], top, back],
  ];
  const [first, second, third, fourth] = spots.map((spot) => mason.surface.at(...spot));
  if (first && second && third && fourth) drawPicture(mason.batch, goods, [first, second, third, fourth]);
  const room = mason.with(site.materials.groundFloor);
  room.ledge(along, bottom, [back, -SHOP_GLASS_M]);
  room.ledge(along, top, [back, -SHOP_GLASS_M]);
  for (const end of along) room.cheek(end, [bottom, top], [back, -SHOP_GLASS_M]);
  const lamp = (along[0] + along[1]) / 2;
  mason.part(
    'trim',
    [lamp, top - 0.05, -SHOP_GLASS_M - 0.25],
    [(along[1] - along[0]) * 0.7, 0.05, 0.1],
    LAMP,
  );
}

function drawGlass(front: Front, along: Span, up: Span, isDoor: boolean): void {
  const { mason, near, site } = front;
  const color = colorNumber(site.facade.frameColor);
  mason.with(site.materials.shopGlass).face(along, up, -SHOP_GLASS_M);
  const [middle, width] = [(along[0] + along[1]) / 2, along[1] - along[0]];
  const [height, tall] = [(up[0] + up[1]) / 2, up[1] - up[0]];
  const out = -SHOP_GLASS_M + 0.05;
  for (const edge of up) near.part('trim', [middle, edge, out], [width, FRAME_M, 0.1], color);
  const posts = isDoor ? [-0.5, -0.24, 0, 0.24, 0.5] : [-0.5, 0.5];
  for (const post of posts)
    near.part('trim', [middle + post * width, height, out], [FRAME_M, tall, 0.1], isDoor ? STEEL : color);
  if (isDoor)
    for (const side of [-0.05, 0.05])
      near.part('trim', [middle + side * width, up[0] + 1.15, out + 0.07], [0.035, 0.9, 0.05], STEEL);
}

/** Shop windows with real depth under the first floor */
export function drawShopWindows(front: Front, { along, up, head, bays, doorBay, goods }: ShopSpace): void {
  const { mason, site } = front;
  const walls = mason.with(site.materials.groundFloor);
  const glass = -SHOP_GLASS_M;
  const step = (along[1] - along[0]) / bays;
  walls.face(front.cut(along, glass + 0.04), [up[1], head], glass + 0.04);
  walls.ledge(front.cut(along, 0), head, [glass, 0]);
  walls.face(front.cut(along, glass + 0.05), [up[0] - FOUNDATION_M, up[0] + DOOR_SILL_M], glass + 0.05);
  for (let bay = 0; bay < bays; bay++) {
    const isDoor = bay === doorBay;
    const from = along[0] + bay * step;
    const [start, end] = front.cut([from, from + step], glass);
    const isLast = LAST(front, from + step);
    const space: Span = [
      Math.max(from, start) + PIER_M / 2 + (bay || from > 0.01 ? 0 : PIER_M),
      Math.min(from + step, end) - PIER_M / 2 - (isLast ? PIER_M : 0),
    ];
    const bottom = up[0] + (isDoor ? DOOR_SILL_M : PLINTH_M);
    drawDisplay(front, space, [bottom, up[1]], goods);
    drawGlass(front, space, [bottom, up[1]], isDoor);
    if (!isDoor) walls.block({ along: space, up: [up[0], bottom], out: [glass - 0.05, glass + 0.06] });
    walls.block({ along: [start, space[0]], up: [up[0], up[1]], out: [glass - 0.05, glass + 0.07] });
    walls.block({ along: [space[1], end], up: [up[0], up[1]], out: [glass - 0.05, glass + 0.07] });
  }
}

/** Main entrance of the centre: light portal that stands out, with a deep canopy and lamps */
export function drawPortal(front: Front, [from, to]: Span, [bottom, top]: Span): void {
  const { mason } = front;
  const reach = 2.3;
  const side = 0.24;
  for (const along of [
    [from - side, from],
    [to, to + side],
  ] as const)
    front.bar(along, [bottom - FOUNDATION_M, top], [-SHOP_GLASS_M, 0.35]);
  const canopy: Span = [from - 0.7, to + 0.7];
  front.bar(canopy, [top, top + 0.3], [-SHOP_GLASS_M, reach]);
  const count = Math.max(2, Math.round((to - from) / 1.2));
  for (let i = 0; i < count; i++)
    for (const out of [0.7, 1.7])
      mason.part(
        'trim',
        [from + ((i + 0.5) * (to - from)) / count, top - 0.01, out],
        [0.34, 0.03, 0.34],
        LAMP,
      );
}
