import type { Random } from '../../shared/random';

const COATS = [
  0x294661, 0x6698ad, 0xc4954f, 0x4f7565, 0xa44d3c, 0xd8c39a, 0xe9e5da, 0x29292a, 0x6e6f4d, 0x8c3b4a,
  0x7b7f86, 0x8fa58c, 0x4a3f5c, 0xc98f86, 0x35505a, 0x8a6a4c,
] as const;
const PANTS = [0x293a51, 0x363333, 0x242227, 0x526a7c, 0x8b7d66, 0x5b5d52, 0x3f4f6b, 0x6b5a4a] as const;
const SKINS = [0xb37c61, 0xdca68d, 0xbf8463, 0x995c3f] as const;
const HAIRS = [0x31271e, 0x6b4a30, 0xa88050, 0x211914, 0x4a3324, 0x8a4f2c, 0xc2a06a] as const;

export interface PasserLook {
  /** Which of the four faces and hairstyles. */
  style: number;
  coat: number;
  pants: number;
  skin: number;
  hair: number;
  hasShorts: boolean;
  hasBackpack: boolean;
  hasCap: boolean;
  hasGlasses: boolean;
}

const pickFrom = <Item>(items: readonly Item[], random: Random): Item =>
  items[Math.floor(random() * items.length)] as Item;

/**
 * The look of the passer-by with this number: the clothes are drawn, the rest follows from the number.
 * Draws three random numbers (coat, trousers and a skin colour that the style then replaces) to keep
 * the sequence that the whole city shares.
 */
export function passerLook(index: number, random: Random): PasserLook {
  const coat = pickFrom(COATS, random);
  const pants = pickFrom(PANTS, random);
  pickFrom([0xbf8260, 0xe7b38a, 0x9c6446], random);
  const style = index % 4;
  return {
    style,
    coat,
    pants,
    skin: SKINS[style] as number,
    // Not in step with the four styles, so that every style has every colour
    hair: HAIRS[index % HAIRS.length] as number,
    hasShorts: index % 3 === 0,
    hasBackpack: index % 5 === 2,
    hasCap: index % 6 === 0,
    hasGlasses: index % 3 === 1,
  };
}

export interface PasserPath {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
}

export interface PasserWalk {
  scale: number;
  offset: number;
  speed: number;
}

/** How big a passer-by is and how fast and from where in the round trip they walk. Draws three random numbers. */
export function passerWalk(random: Random): PasserWalk {
  const scale = 0.92 + random() * 0.15;
  const offset = random();
  const speed = 0.85 + random() * 0.52;
  return { scale, offset, speed };
}
