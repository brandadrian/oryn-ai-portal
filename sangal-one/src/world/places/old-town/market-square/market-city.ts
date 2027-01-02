import type { Material } from 'three';

/** What the market square takes from the measured city and from the other former scripts */
export interface MarketCity {
  /** Materials of the roofs of the measured city, tiled in four colours and flat */
  tileTints: readonly Material[];
  flatRoof: Material;
  /** Face of a church clock */
  clock: Material;
}
