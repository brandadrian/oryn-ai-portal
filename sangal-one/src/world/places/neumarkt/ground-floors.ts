import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import type { Span } from '../../building-kit/masonry/wall-surface';
import type { PlaceTools } from '../../building-kit/place-tools';
import { drawLetters } from '../../building-kit/shop-front/shop-front-builder';
import type { Shop } from '../../building-kit/shop-front/shop-front';
import type { SignSheet } from '../../building-kit/sign-sheet';
import { WallFrame } from '../../building-kit/wall-frame';
import type { MeasuredTile } from '../measured-tile';
import { Front, type BuildingSite } from './front';
import { drawPodiumCorners, drawPodiumFloor } from './podium';
import { drawPortal, drawShopWindows, SHOP_GLASS_M } from './shop-windows';
import type { NeumarktWall } from './walls';

export const MIN_SHOP_LENGTH = 2.2;
const MIN_CLADDING_ABOVE_SHOP = 2.5;
const SHOP_REACH = 7;
const FOUNDATION_M = 1;
const SIGN_M = 0.56;
const SIGN_STRIP_M = 0.76;
/** The sign is drawn for a shop front that lies on the wall, here the front stands further back */
const SIGN_LIFT_M = -SHOP_GLASS_M - 0.2;
const SIGN_OUT_M = 0.34;

/** Height of the ground of a tile, from its own measured grid */
export type HeightOnTile = (tile: MeasuredTile, x: number, z: number) => number;

/** Piece of a wall that follows the slope of the street */
interface Segment {
  front: Front;
  along: Span;
  x: number;
  z: number;
  base: number;
  podiumTop: number;
  frame: WallFrame;
}

function splitWall(site: BuildingSite, heightOnTile: HeightOnTile, wall: NeumarktWall): Segment[] {
  const count = Math.max(1, Math.round(wall.length / site.facade.segmentLength));
  const front = new Front(site, wall);
  const step = wall.length / count;
  const pointAt = (along: number, out = 0): { x: number; z: number } => {
    const [x, , z] = front.mason.surface.at(along, 0, out);
    return { x, z };
  };
  return Array.from({ length: count }, (_, index) => {
    const along: Span = [index * step, (index + 1) * step];
    const [first, second] = along.map((end) => {
      const { x, z } = pointAt(end, 1);
      return heightOnTile(wall.tile, x, z);
    });
    const base = ((first ?? 0) + (second ?? 0)) / 2;
    const line = { from: pointAt(along[0]), to: pointAt(along[1]), base, eave: wall.podiumTop };
    return {
      ...pointAt((index + 0.5) * step),
      ...{ front, along, base, podiumTop: wall.podiumTop },
      frame: new WallFrame(site.batch, line, SIGN_LIFT_M),
    };
  });
}

function nearest<Item extends { x: number; z: number }>(
  items: readonly Item[],
  { x, z }: { x: number; z: number },
): Item | null {
  const distance = (item: Item) => Math.hypot(item.x - x, item.z - z);
  return items.reduce<Item | null>(
    (best, item) => (!best || distance(item) < distance(best) ? item : best),
    null,
  );
}

export interface GroundFloorSite {
  tools: PlaceTools;
  sheet: SignSheet;
  heightOnTile: HeightOnTile;
  place: NeumarktContent;
}

type PlacedShop = NeumarktContent['shops'][number];

function goodsNear(shops: readonly PlacedShop[], segment: Segment): Shop['goods'] {
  const neighbour = nearest(shops, segment);
  return neighbour && Math.hypot(neighbour.x - segment.x, neighbour.z - segment.z) < SHOP_REACH * 2
    ? neighbour.goods
    : 'clothes';
}

function drawSegment(
  { tools, sheet, place }: GroundFloorSite,
  segment: Segment,
  shop: PlacedShop | undefined,
): void {
  const { front, along, base, podiumTop, frame } = segment;
  const { facade } = front.site;
  const height = Math.min(facade.shopHeight, podiumTop - base - MIN_CLADDING_ABOVE_SHOP);
  const head = base + height + 0.1;
  const bays = Math.max(1, Math.round((along[1] - along[0]) / facade.bayWidth));
  const doorBay = shop ? Math.floor(bays / 2) : -1;
  drawPodiumFloor(front, along, [head, podiumTop]);
  drawShopWindows(front, {
    ...{ along, head, bays, doorBay },
    up: [base, base + height - SIGN_STRIP_M],
    goods: tools.shopFronts.goods.pictureOf(shop?.goods ?? goodsNear(place.shops, segment)),
  });
  const up = height - 0.14 - SIGN_M / 2;
  const width = along[1] - along[0];
  frame.block([0, up, SIGN_OUT_M], [width - 2, SIGN_M, 0.1], shop?.signColor ?? facade.groundFloorColor);
  if (shop?.sign) drawLetters(frame, sheet, shop, { middle: 0, up, width });
  if (shop?.isEntrance) {
    const step = width / bays;
    const from = along[0] + doorBay * step;
    drawPortal(front, [from, from + step], [base, base + height - SIGN_STRIP_M]);
  }
  const reach = front.cut(along, facade.canopyReach);
  front.bar(
    [Math.min(along[0], reach[0]), Math.max(along[1], reach[1])],
    [base + height + 0.02, base + height + 0.18],
    [0, facade.canopyReach],
  );
}

/** Shops and the first floor above them, along all walls that stand on the ground */
export function drawGroundFloors(floors: GroundFloorSite, sites: readonly BuildingSite[]): void {
  const { heightOnTile, place } = floors;
  const segments = sites.flatMap((site) =>
    site.walls
      .filter((wall) => wall.isOnGround && wall.length > MIN_SHOP_LENGTH)
      .flatMap((wall) => splitWall(site, heightOnTile, wall)),
  );
  const shopOf = new Map(place.shops.map((shop) => [nearest(segments, shop), shop]));
  for (const segment of segments) drawSegment(floors, segment, shopOf.get(segment));
  for (const front of new Set(segments.map((segment) => segment.front)))
    drawPodiumCorners(front, segments.find((segment) => segment.front === front)?.podiumTop ?? 0);
  for (const site of sites)
    for (const wall of site.walls)
      if (wall.isOnGround && wall.length <= MIN_SHOP_LENGTH) {
        const front = new Front(site, wall);
        front.mason.face(front.spanAt(0), [wall.base - FOUNDATION_M, wall.podiumTop], 0);
      }
}
