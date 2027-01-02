import type { Random } from '../../shared/random';

const COATS = [0x1b4569, 0x6698ad, 0xe8a440, 0x458466, 0xcf5133, 0xe1c998, 0xf5f1e5, 0x29292a] as const;
const PANTS = [0x293a51, 0x363333, 0x242227, 0x526a7c] as const;
const SKINS = [0xb37c61, 0xdca68d, 0xbf8463, 0x995c3f] as const;
const HAIRS = [0x31271e, 0x664731, 0x62544d, 0x211914] as const;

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
    hair: HAIRS[style] as number,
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
