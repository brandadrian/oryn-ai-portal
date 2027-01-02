import type { CultureMuseumContent } from '../../../../content/schemas/landmarks';
import { hexNumber } from '../../place-kit/house-looks';

export type MuseumColors = Record<keyof CultureMuseumContent['colors'], number>;

/** How far the columns and the walls beside them stand before the measured wall */
export const ORDER_OUT_M = 1.5;
export const TREAD_M = 0.34;
/** Part of a round shaft in the catalog */
export const SHAFT = 'museumShaft';

export const readColors = (colors: CultureMuseumContent['colors']): MuseumColors => ({
  plaster: hexNumber(colors.plaster),
  stone: hexNumber(colors.stone),
  base: hexNumber(colors.base),
  door: hexNumber(colors.door),
  gutter: hexNumber(colors.gutter),
  iron: hexNumber(colors.iron),
});
