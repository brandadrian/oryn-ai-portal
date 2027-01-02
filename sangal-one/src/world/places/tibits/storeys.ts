import type { Span } from '../../building-kit/masonry/wall-surface';

// Heights of the house in metres above the pavement at the entrance, measured in the photos against the surveyed eave

/** The walls begin below the pavement, because the square falls to the west */
export const GROUND = -1.3;
export const PLINTH_TOP = 1.5;
/** Opening of the former banking hall with the row of low windows under it */
export const HALL: Span = [1.6, 6.35];
export const LOW_WINDOW: Span = [1.68, 2.5];
export const HALL_WINDOW: Span = [2.85, 6.35];
export const PILASTER_TOP = 6.35;
/** Plain band with the lettering */
export const BAND: Span = [6.6, 7.9];
export const BAND_TOP = 8.08;
export const FIRST_FLOOR: Span = [8.12, 10.6];
export const SECOND_FLOOR: Span = [11.95, 13.85];
export const EAVE = 14.86;
