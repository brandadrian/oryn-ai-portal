import { createRandomFor, type Random } from '../../shared/random';
import type { BuildingKit } from '../building-kit/building-kit';
import { createHouseStyle, pickOne, type HouseStyle, type OrielLook } from '../building-kit/house-style';

export const SIGN_COLORS = [
  '#34383a',
  '#2f3f46',
  '#4a463c',
  '#3a3f4a',
  '#4b2f2a',
  '#2f4a3f',
  '#55493a',
  '#3f3a4f',
  '#5a3038',
  '#26323d',
];
const AWNING_COLORS = [0xe6e0d2, 0xd8d2c4, 0xcfd2cf, 0x4a4d4c, 0x7a3a34, 0x3f5b4c, 0xb99a5a];
const SLATE = 0x4a5054;
const COPPER = 0x6fa08a;
type OrielColors = Pick<OrielLook, 'body' | 'trim' | 'panel' | 'accent'>;
const ORIELS: readonly OrielColors[] = [
  { body: 0x76858c, trim: 0x85929a, panel: ['wappen', '#dcb36a', '#2f6a4a'], accent: 0xd9a95a },
  { body: 0x6e3a2c, trim: 0x7a4434, panel: ['girlande', '#8f3b2c', '#d9ac45'], accent: 0xb08a4a },
  { body: 0xb9b3a2, trim: 0xc6c0af, panel: ['blumen', '#efeade', '#4f7a44'], accent: 0x9a4a3a },
  { body: 0x8a5a30, trim: 0x966638, panel: ['schnitzwerk', '#6e431c', '#9a6230'], accent: 0xb0803a },
  { body: 0xa9adab, trim: 0xb5b9b6, panel: ['ranken', '#466a78', '#7aa08a'], accent: 0xc9b070 },
  { body: 0x5d6b62, trim: 0x6a786e, panel: ['feld', '#5d6b62', '#b9b08c'], accent: 0xc2b88f },
];

export type HouseChanges = Partial<HouseStyle>;
/** What is known about houses: their own descriptions, and the names of the shops in them */
export interface KnownHouses {
  /** Description by hand, undefined for an invented house */
  describe: (id: string) => HouseChanges | undefined;
  /** First the address, then the shops */
  names: Readonly<Record<string, readonly string[] | undefined>>;
}

/** Style of a house in the old town. A described house keeps only the walls and sizes that are missing in it. */
export function createOldTownStyle(
  id: string,
  isPlain: boolean,
  kit: BuildingKit,
  known: KnownHouses,
): HouseStyle {
  const style = createHouseStyle(id, isPlain, kit.materials);
  const described = known.describe(id);
  if (described)
    return { ...style, kind: 'plain', shutter: null, hasHoods: false, hasShop: true, ...described };
  if (isPlain) return style;
  const random = createRandomFor(Number(id) + 77);
  const shops = chooseShops(known.names[id] ?? [], random);
  const windows = random() < 0.5 ? { group: 2, axis: 3 + random() * 0.5 } : {};
  const oriel = style.kind !== 'city' && random() < 0.3 ? inventOriel(random) : {};
  const lamp = random() < 0.16 ? { lamp: random() < 0.5 ? -0.44 : 0.44 } : {};
  const hasAttic = random() < (style.kind === 'city' ? 0.7 : 0.35);
  return { ...style, ...shops, ...windows, ...oriel, ...lamp, hasAttic };
}

function chooseShops(names: readonly string[], random: Random): HouseChanges {
  if (names.length < 2) return { hasShop: random() < 0.08 };
  return {
    hasShop: true,
    shops: names.slice(1, 4),
    signColor: pickOne(SIGN_COLORS, random),
    ...(random() < 0.45 && { awning: pickOne(AWNING_COLORS, random) }),
    ...(random() < 0.35 && { plate: names[1] }),
  };
}

function inventOriel(random: Random): HouseChanges {
  const colors = pickOne(ORIELS, random);
  // The properties are filled from top to bottom, each takes the next random number
  return {
    oriel: {
      ...colors,
      at: (random() - 0.5) * 0.3,
      width: 2 + random() * 0.7,
      floors: random() < 0.4 ? 2 : 1,
      windows: random() < 0.4 ? 2 : 3,
      roof: pickOne(['hip', 'bell', 'bell', 'balcony', 'flat'] as const, random),
      roofColor: pickOne([SLATE, COPPER, SLATE], random),
    },
    hasBands: random() < 0.4,
  };
}
