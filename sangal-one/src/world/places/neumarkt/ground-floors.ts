import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { Shop } from '../../building-kit/shop-front/shop-front';
import type { SignSheet } from '../../building-kit/sign-sheet';
import { WallFrame } from '../../building-kit/wall-frame';
import type { MeasuredTile } from '../measured-tile';
import type { NeumarktWall } from './walls';

export const MIN_SHOP_LENGTH = 2.2;
const MIN_CLADDING_ABOVE_SHOP = 2.5;
const SHOP_REACH = 7;

/** Height of the ground of a tile, from its own measured grid */
export type HeightOnTile = (tile: MeasuredTile, x: number, z: number) => number;

interface Segment {
  x: number;
  z: number;
  podiumTop: number;
  frame: WallFrame;
}

/** Each wall is cut into pieces that follow the slope of the street */
function splitWall(
  batch: CityBatch,
  heightOnTile: HeightOnTile,
  segmentLength: number,
  wall: NeumarktWall,
): Segment[] {
  const count = Math.max(1, Math.round(wall.length / segmentLength));
  const at = (index: number): [number, number] => [
    wall.x1 + ((wall.x2 - wall.x1) * index) / count,
    wall.z1 + ((wall.z2 - wall.z1) * index) / count,
  ];
  const outX = -(wall.z2 - wall.z1) / wall.length;
  const outZ = (wall.x2 - wall.x1) / wall.length;
  return Array.from({ length: count }, (_, index) => {
    const [x1, z1] = at(index);
    const [x2, z2] = at(index + 1);
    const [first, second] = [
      heightOnTile(wall.tile, x1 + outX, z1 + outZ),
      heightOnTile(wall.tile, x2 + outX, z2 + outZ),
    ];
    const base = (first + second) / 2;
    return {
      x: (x1 + x2) / 2,
      z: (z1 + z2) / 2,
      podiumTop: wall.podiumTop,
      frame: new WallFrame(batch, {
        from: { x: x1, z: z1 },
        to: { x: x2, z: z2 },
        base,
        eave: wall.podiumTop,
      }),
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
  batch: CityBatch;
  sheet: SignSheet;
  heightOnTile: HeightOnTile;
  place: NeumarktContent;
}

export function drawGroundFloors(
  { tools, batch, sheet, heightOnTile, place }: GroundFloorSite,
  walls: NeumarktWall[],
): void {
  const { facade } = place;
  const plainGlass: Shop = {
    sign: '',
    signColor: facade.groundFloorColor,
    textColor: '#ffffff',
    goods: 'clothes',
  };
  const segments = walls
    .filter((wall) => wall.isOnGround && wall.length > MIN_SHOP_LENGTH)
    .flatMap((wall) => splitWall(batch, heightOnTile, facade.segmentLength, wall));
  const shopOf = new Map(place.shops.map((shop) => [nearest(segments, shop), shop]));
  for (const segment of segments) {
    const neighbour = nearest(place.shops, segment);
    const nearGoods =
      neighbour && Math.hypot(neighbour.x - segment.x, neighbour.z - segment.z) < SHOP_REACH * 2
        ? neighbour.goods
        : plainGlass.goods;
    const shop: Shop = shopOf.get(segment) ?? {
      ...plainGlass,
      goods: nearGoods,
    };
    const height = Math.min(
      facade.shopHeight,
      segment.podiumTop - segment.frame.base - MIN_CLADDING_ABOVE_SHOP,
    );
    const bays = Math.max(1, Math.round(segment.frame.length / facade.bayWidth));
    tools.shopFronts.draw(
      segment.frame,
      {
        height,
        style: 'glass',
        wallColor: facade.groundFloorColor,
        frameColor: facade.frameColor,
        plinthColor: facade.frameColor,
        plinthHeight: 0.2,
        bayWidth: facade.bayWidth,
        doorBay: shopOf.has(segment) ? Math.floor(bays / 2) : -1,
        shops: [shop],
      },
      sheet,
    );
    segment.frame.block(
      [0, height + 0.1, facade.canopyReach],
      [segment.frame.length, 0.16, facade.canopyReach],
      facade.lineColor,
    );
  }
}
