import type { Goods } from './goods-display';
import type { SignFont, SignText } from '../sign-sheet';

/** One shop as it is described in the content of a year */
export interface Shop {
  /** Lettering above the windows, empty for none */
  sign: string;
  signColor: string;
  textColor: string;
  font?: SignFont | undefined;
  goods: Goods;
  awningColor?: string | null | undefined;
  /** Board at a right angle to the wall */
  hangingSign?: (SignText & { color: string }) | null | undefined;
  hangingAt?: 'left' | 'right' | undefined;
  /** Part of the front compared with the other shops, 1 if left out */
  share?: number | undefined;
}

/** Ground floor of a house with one or more shops side by side */
export interface ShopFront {
  /** Height of the ground floor in metres */
  height: number;
  style: 'arches' | 'glass';
  wallColor: string;
  frameColor: string;
  plinthColor?: string | undefined;
  plinthHeight: number;
  /** Colour of the stones around arches */
  archColor?: string | undefined;
  /** Width of one shop window */
  bayWidth: number;
  /** Number of the bay with the door, several for more than one shop. The first one is 0 */
  doorBay?: number | readonly number[] | undefined;
  shops: readonly Shop[];
}

/** One shop window or door */
export interface Bay {
  middle: number;
  width: number;
  isDoor: boolean;
  goods: Goods;
}

/** A shop with its share of the front, seen from the middle of the wall */
export interface ShopPart {
  shop: Shop;
  left: number;
  right: number;
}

/** Shares the length of the wall among the shops. */
export function divideFront(shops: readonly Shop[], length: number): ShopPart[] {
  const total = shops.reduce((sum, shop) => sum + (shop.share ?? 1), 0);
  let left = -length / 2;
  return shops.map((shop) => {
    const right = left + (length * (shop.share ?? 1)) / total;
    const part = { shop, left, right };
    left = right;
    return part;
  });
}

const PIER_M = 0.34;

/** Windows and doors of equal width. The narrow sides of a house have no doors. */
export function planBays(
  front: ShopFront,
  parts: readonly ShopPart[],
  length: number,
  hasDoors: boolean,
): Bay[] {
  const count = Math.max(1, Math.round(length / front.bayWidth));
  const step = length / count;
  const doors = hasDoors ? [front.doorBay].flat() : [];
  return Array.from({ length: count }, (_, index) => {
    const middle = (index + 0.5) * step - length / 2;
    const part = parts.find(({ right }) => middle < right) ?? parts.at(-1);
    return {
      middle,
      width: step - PIER_M,
      isDoor: doors.includes(index),
      goods: part?.shop.goods ?? 'empty',
    };
  });
}
