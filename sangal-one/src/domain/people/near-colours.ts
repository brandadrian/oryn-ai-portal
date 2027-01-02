// The colours of a person near the player (FR-089 point 4): as far as possible those of the simple figure,
// so that nobody changes clothes while the player comes closer
import type { PasserLook } from './passer-look';

export const COLOURED_PARTS = ['skin', 'hair', 'top', 'second', 'bottom', 'shoes'] as const;
export type PersonColours = Record<(typeof COLOURED_PARTS)[number], number>;

const SKINS = [0xe0ac92, 0xc99478, 0xd6a184, 0xa8704f, 0xe6b79c, 0x7d4e37, 0xc08a6a] as const;
const GREYS = [0xb9b5ad, 0x8f8a82, 0xd2cfc8] as const;
const SECONDS = [0xefebe1, 0x2b3442, 0xa9bccb, 0xd9cdb4, 0x3a3a3c, 0xb8624e] as const;
const SHOES = [0x2b2724, 0xe3dfd6, 0x5a4636, 0x3a4350, 0x8a7a68] as const;

/** `number` is that of the person in the list of the city. Different steps, so that the parts mix freely. */
export function nearColours(
  { coat, pants, hair }: Pick<PasserLook, 'coat' | 'pants' | 'hair'>,
  number: number,
  isGrey: boolean,
): PersonColours {
  const pick = <Item>(items: readonly Item[], step: number): Item =>
    items[Math.floor(number / step) % items.length] as Item;
  return {
    skin: pick(SKINS, 2),
    hair: isGrey ? pick(GREYS, 2) : hair,
    top: coat,
    // Stripes and the shirt below a jacket must be seen
    second: pick(
      SECONDS.filter((colour) => !isAlike(colour, coat)),
      3,
    ),
    bottom: pants,
    shoes: pick(SHOES, 5),
  };
}

const brightness = (colour: number): number =>
  ((colour >> 16) & 255) * 0.3 + ((colour >> 8) & 255) * 0.59 + (colour & 255) * 0.11;
const LEAST_CONTRAST = 45;
const isAlike = (first: number, second: number): boolean =>
  Math.abs(brightness(first) - brightness(second)) < LEAST_CONTRAST;
