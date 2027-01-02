import type { Material } from 'three';

/** What the market square takes from the measured city and from the other former scripts */
export interface MarketCity {
  /** Materials of the roofs of the measured city, tiled in four colours and flat */
  tileTints: readonly Material[];
  flatRoof: Material;
  /** Face of a church clock */
  clock: Material;
  footprints: () => Footprints;
  /** Plaster of a house, by its number of the survey */
  wallOf: (id: string) => Material;
}

/** Footprints of the measured city, one value per pixel; `area` starts with the west and north edge */
export interface Footprints {
  area: readonly number[];
  foot: { w: number; grid: Record<number, number> };
}
