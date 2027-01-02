import type { HouseUse, TileHouse } from '../../../domain/city/tile';
import { createRandomFor, type Random } from '../../../shared/random';
import type { BuildingKit } from '../../building-kit/building-kit';
import { createHouseStyle, pickOne, type HouseStyle } from '../../building-kit/house-style';
import { SIGN_COLORS, type HouseChanges } from '../invented-style';

/** What a place changes about a measured house */
export interface QuarterLook {
  /** Is not drawn, because a place draws it by hand */
  isHidden?: boolean | undefined;
  wallColor?: number | undefined;
  roofColor?: number | undefined;
  hasShingles?: boolean | undefined;
  style?: HouseChanges | undefined;
}
export type QuarterLooks = (id: string) => QuarterLook | undefined;

/** Uses without painted shutters and cornices */
const PLAIN_USES: ReadonlySet<HouseUse> = new Set(['block', 'modern', 'hall', 'farm']);

type Sizes = Pick<HouseStyle, 'axis'> & Partial<HouseStyle>;
const SIZES: Partial<Record<HouseUse, (random: Random) => Sizes>> = {
  villa: (random) => ({ axis: 2.5 + random() }),
  block: (random) => ({ axis: 2.9 + random() * 0.8, windowWidth: 1.35, windowHeight: 1.55 }),
  modern: (random) => ({ axis: 3.1 + random() * 0.9, windowWidth: 1.9, windowHeight: 1.75 }),
  farm: () => ({ axis: 3.4, windowWidth: 0.9, windowHeight: 1.05 }),
};

/** Only shops with a window. Car parks, schools and the like get a plain front. */
export function findShops({ s: use, shops }: TileHouse, { shops: lists }: BuildingKit): string[] | null {
  if (!shops || use === 'hall') return shops ?? null;
  const known = shops.filter((name) => (lists.kinds[name] ?? -1) >= 0);
  return known.length ? known : null;
}

/** Style of a house in the districts. `house.shops` has to be reduced to real shops before. */
export function createDistrictStyle(
  { id, s: use, shops }: TileHouse,
  kit: BuildingKit,
  changes: HouseChanges = {},
): HouseStyle {
  const style = createHouseStyle(id, PLAIN_USES.has(use), kit.materials);
  const random = createRandomFor(Number(id) + 31);
  const signColor = shops ? { signColor: pickOne(SIGN_COLORS, random) } : {};
  const kind = use === 'villa' && style.kind === 'city' ? 'town' : style.kind;
  return {
    ...style,
    kind,
    hasShop: Boolean(shops),
    shops: shops ?? null,
    ...signColor,
    ...SIZES[use]?.(random),
    ...changes,
  };
}
