import { Color } from 'three';
import { pickOne } from '../house-style';
import type { ShopSite } from './shop-site';

const COLORS = [0x8a2f33, 0x2f5d4b, 0xd9c8a0, 0x3b5470];
const DARK_INK = '#3a3630';
const LIGHT_INK = '#f2e9d2';
/** Distance of the awning from both ends of the wall */
const MARGIN_M = 0.3;

/** One awning over the whole front, on the main side with the names of the shops. */
export function drawOwnAwning(shop: ShopSite, names: readonly string[]): void {
  const { frame, kit, style, wall, length, ground } = shop;
  const color = style.awning;
  if (color === undefined) return;
  const material = kit.awning(color);
  const [left, right] = [-length / 2 + MARGIN_M, length / 2 - MARGIN_M];
  frame.slope(material, [left, right], [ground - 1, 1.5], [ground - 0.24, 0.3]);
  // The same from below, a little deeper
  frame.slope(material, [right, left], [ground - 1.01, 1.5], [ground - 0.25, 0.3]);
  if (wall.isMain) drawNamesOnAwning(shop, names, color);
  frame.part('part', [0, ground - 1.13, 1.5], [length - 0.6, 0.3, 0.03], color);
}

function drawNamesOnAwning(
  { frame, kit, length, ground }: ShopSite,
  names: readonly string[],
  color: number,
): void {
  const tone = new Color(color);
  const ink = tone.getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? DARK_INK : LIGHT_INK;
  for (const [index, name] of names.entries()) {
    const left = -length / 2 + MARGIN_M + (index * (length - 0.6)) / names.length;
    const right = left + (length - 0.6) / names.length;
    const margin = (right - left - Math.min(right - left, 3.4)) / 2;
    frame.face(
      kit.signs.get(name, `#${tone.getHexString()}`, ink),
      [left + margin, right - margin],
      [ground - 1.28, ground - 0.98],
      1.52,
    );
  }
}

/** Small awnings over the windows, the door stays free. */
export function drawShopAwning({ frame, kit, style, bays, step, doorBay, length, glassTop }: ShopSite): void {
  const color = pickOne(COLORS, style.random);
  const material = kit.awning(color);
  const half = step * 0.46;
  for (let j = 0; j < bays; j++) {
    if (j === doorBay && bays > 1) continue;
    const middle = (j + 0.5) * step - length / 2;
    frame.slope(material, [middle - half, middle + half], [glassTop - 0.35, 1.15], [glassTop + 0.12, 0.2]);
    frame.part('part', [middle, glassTop - 0.43, 1.14], [half * 2, 0.17, 0.03], color);
  }
}
