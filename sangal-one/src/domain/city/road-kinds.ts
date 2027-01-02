/** Width in metres and colour of the ways, by their kind in OpenStreetMap. The first ones lie on top. */
export const ROAD_LOOKS: Readonly<Record<string, readonly [width: number, color: string]>> = {
  motorway: [11, '#5d5c5a'],
  trunk: [9, '#62605d'],
  primary: [8.4, '#64625f'],
  secondary: [7.6, '#666461'],
  tertiary: [6.6, '#686663'],
  residential: [5.4, '#6c6a67'],
  unclassified: [5, '#6c6a67'],
  living_street: [4.8, '#77736c'],
  service: [3.4, '#76736e'],
  pedestrian: [5, '#9b948a'],
  footway: [1.9, '#a39c90'],
  path: [1.3, '#a8977a'],
  track: [2.6, '#a08f74'],
  cycleway: [2.2, '#8f7f78'],
  steps: [2, '#b3aca0'],
};
export const UNKNOWN_ROAD = [3, '#76736e'] as const;
export const KINDS_WITH_SIDEWALK: ReadonlySet<string> = new Set([
  'primary',
  'secondary',
  'tertiary',
  'residential',
  'unclassified',
]);
/** Kinds with a broken line in the middle, if they are not one-way */
export const KINDS_WITH_CENTRE_LINE: ReadonlySet<string> = new Set([
  'trunk',
  'primary',
  'secondary',
  'tertiary',
]);

/** Slip roads look like the road they lead to. */
export const roadKindOf = (kind: string): string => kind.replace('_link', '');

/** Half width of the asphalt that is drawn in the old town, by kind */
const OLD_TOWN_HALF_WIDTH_M: Partial<Record<string, number>> = { service: 2.1, residential: 3 };
export const oldTownHalfWidth = (kind: string): number => OLD_TOWN_HALF_WIDTH_M[kind] ?? 4;

/** Service ways on the abbey square are paved */
const ABBEY_SQUARE = { minX: -78, maxX: 96, minZ: 65, maxZ: 151 };
export const isOnAbbeySquare = ([x, z]: readonly [x: number, z: number]): boolean =>
  x > ABBEY_SQUARE.minX && x < ABBEY_SQUARE.maxX && z > ABBEY_SQUARE.minZ && z < ABBEY_SQUARE.maxZ;
