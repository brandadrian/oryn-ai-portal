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
  /** In trunks or a swimsuit and barefoot. Then the coat is the suit and the pants are the trunks. */
  bathes?: boolean;
}

const SWIMWEAR = [
  0x1f6f9c, 0xb8324a, 0x1e2a44, 0xe2a33a, 0x2f8f7a, 0x5a3b7c, 0xd9603b, 0x22262b, 0x7fb6d6, 0xd8567f,
] as const;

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

/** The same person in bathing clothes. `number` is the one in the list of the city. */
export function bathingLook(look: PasserLook, number: number): PasserLook {
  const suit = SWIMWEAR[Math.floor(number / 2) % SWIMWEAR.length] as number;
  const bare = { hasShorts: true, hasBackpack: false, hasCap: false, hasGlasses: false };
  return { ...look, ...bare, coat: suit, pants: suit, bathes: true };
}

const DARK_SHOES = 0x302d27;
const LIGHT_SHOES = 0xf7efe3;
const SHOE_SOLES = 0xb6b5b2;

/** The colour of every part of the simple figure between the neck and the ground */
export function clothesOf({ style, coat, pants, skin, hasShorts, hasGlasses, bathes }: PasserLook) {
  if (bathes) {
    const isWoman = style % 2 === 1;
    const [torso, thighs] = isWoman ? [coat, skin] : [skin, pants];
    return { torso, hips: pants, sleeves: skin, thighs, calves: skin, shoes: skin, soles: skin };
  }
  const shoes = hasGlasses ? LIGHT_SHOES : DARK_SHOES;
  const calves = hasShorts ? skin : pants;
  return { torso: coat, hips: pants, sleeves: coat, thighs: pants, calves, shoes, soles: SHOE_SOLES };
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
