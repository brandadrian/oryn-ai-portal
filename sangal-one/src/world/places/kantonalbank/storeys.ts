import type { Span } from '../../building-kit/masonry/wall-surface';

// Heights in metres above the Marktplatz, like the survey. The street rises by three metres around the building.

/** The building floats: its storeys rest on a wide band above a ground floor of glass */
export const BAND: Span = [5.15, 6.6];
export const PARAPET: Span = [20.45, 21.35];
const FLOORS = 5;
const FLOOR_M = 2.85;
const WINDOW: Span = [6.72, 8.57];

export const WINDOW_ROWS: readonly Span[] = Array.from({ length: FLOORS }, (_, floor) => [
  WINDOW[0] + floor * FLOOR_M,
  WINDOW[1] + floor * FLOOR_M,
]);

// Distances before the surveyed wall

export const OUT = { band: 0.35, rib: 0.12, parapet: 0.16, spandrel: -0.28, glass: -0.42, hall: -1.5 };
