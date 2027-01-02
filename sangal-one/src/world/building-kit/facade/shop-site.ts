import type { BuildingKit } from '../building-kit';
import type { HouseStyle } from '../house-style';
import type { FacadeSite } from './facade-site';

/** Displays that suit any shop */
export const INVENTED_DISPLAYS = [0, 1, 2];

/** A shop front with everything that is calculated once */
export interface ShopSite extends FacadeSite {
  length: number;
  bays: number;
  /** Width of a bay */
  step: number;
  /** Window display per shop */
  displays: readonly number[];
  frameColor: number;
  doorBay: number;
  /** Upper edge of the glass */
  glassTop: number;
  pier: number;
  board: string;
  /** Lettering of a shop without own name */
  trade: string;
  /** Names of the shops if they are known */
  names: readonly string[] | undefined;
}

/** Display that suits the shop, otherwise any of the first three. */
export function displayKind(kit: BuildingKit, style: HouseStyle, index: number): number {
  return kit.shops.kinds[style.shops?.[index] ?? ''] ?? Math.floor(style.random() * INVENTED_DISPLAYS.length);
}
