import type { Material } from 'three';
import { createRandomFor, type Random } from '../../shared/random';
import type { FacadeMaterials } from './facade-materials';

/** town: simple plaster, city: cornices and corner stones, timber: visible beams, plain: new or without decoration */
export type HouseKind = 'town' | 'city' | 'timber' | 'plain';
export type OrielRoof = 'hip' | 'bell' | 'balcony' | 'flat';

/** A bay that hangs on the front. Sizes in metres, colours as numbers. */
export interface OrielLook {
  /** Place on the front: -0.5 is its left end, 0.5 its right end */
  at: number;
  width: number;
  depth?: number | undefined;
  /** Number of floors it covers */
  floors: number;
  /** Floor on which it begins, 0 is the first above the shop */
  from?: number | undefined;
  /** Windows side by side */
  windows?: number | undefined;
  body: number;
  trim?: number | undefined;
  accent?: number | undefined;
  console?: number | undefined;
  sash?: number | undefined;
  /** Motif, ground, ink and sometimes the colour of the gold */
  panel: readonly [motif: string, ground: string, ink: string, gold?: string];
  roof: OrielRoof;
  roofColor?: number | undefined;
  hasSpire?: boolean | undefined;
}

/** How one house looks. Everything that is optional is left out when it is missing. */
export interface HouseStyle {
  kind: HouseKind;
  /** Numbers of this house. Every part that is drawn takes the next ones, so the order of drawing is fixed. */
  random: Random;
  wall: Material;
  /** Wall of the ground floor */
  base?: Material | undefined;
  /** Colour of sills and cornices */
  stone: number;
  beam: number;
  sash?: number | undefined;
  /** Colour of the shutters */
  shutter?: number | null | undefined;
  /** Distance between two windows */
  axis: number;
  windowWidth: number;
  windowHeight: number;
  /** Windows that stand close together as a group */
  group?: number | undefined;
  /** Small roofs above the windows */
  hasHoods: boolean;
  /** Upper floors, otherwise estimated from the height */
  floors?: number | undefined;
  /** Described by hand, so nothing is invented */
  isOwn?: boolean | undefined;
  hasShop: boolean;
  /** Names of the shops */
  shops?: readonly string[] | null | undefined;
  signColor?: string | undefined;
  signText?: string | undefined;
  awning?: number | undefined;
  /** Text of the board that hangs out into the street */
  plate?: string | undefined;
  /** Place of a lantern on the front, as for an oriel */
  lamp?: number | undefined;
  oriel?: OrielLook | undefined;
  /** Cornice below every row of windows */
  hasBands?: boolean | undefined;
  hasMural?: boolean | undefined;
  dormers?: number | undefined;
  dormerColor?: number | undefined;
  /** Dormers on a house without own description */
  hasAttic?: boolean | undefined;
}

export const SHUTTER_COLORS = [0x3f5b49, 0x2f4a3f, 0x6f2f2a, 0x6d6a5c, 0x4c6070, 0x7a5a3c];
export const STONE_COLORS = [0xcfc2a6, 0xbfb296, 0xd9d0bb, 0xb8ab92];
const BEAM_COLORS = [0x5b3a26, 0x6d2f22, 0x4a3527];
/** Wall colours that suit the kind, as places in the list of plasters */
const TIMBER_WALLS = [1, 7, 0];
const CITY_WALLS = [0, 1, 2, 9, 11, 7];

export function pickOne<Item>(items: readonly Item[], random: Random): Item {
  return items[Math.floor(random() * items.length)] as Item;
}

const pickKind = (random: Random): HouseKind =>
  random() < 0.13 ? 'timber' : random() < 0.34 ? 'city' : 'town';

/** Invents a house from its number. The same number always gives the same house. */
export function createHouseStyle(
  id: number | string,
  isPlain: boolean,
  { plaster, whiteWall }: Pick<FacadeMaterials, 'plaster' | 'whiteWall'>,
): HouseStyle {
  const random = createRandomFor(id);
  const kind = isPlain ? 'plain' : pickKind(random);
  const pickWall = (): Material => {
    if (isPlain) return whiteWall;
    if (kind === 'timber') return plaster[pickOne(TIMBER_WALLS, random)] ?? whiteWall;
    if (kind === 'city') return plaster[pickOne(CITY_WALLS, random)] ?? whiteWall;
    return pickOne(plaster, random);
  };
  // The properties are filled from top to bottom, each takes the next random number
  return {
    random,
    kind,
    wall: pickWall(),
    stone: pickOne(STONE_COLORS, random),
    shutter: kind === 'city' || isPlain || random() < 0.25 ? null : pickOne(SHUTTER_COLORS, random),
    axis: 2.35 + random() * 0.75,
    windowWidth: 0.98 + random() * 0.2,
    windowHeight: 1.6 + random() * 0.25,
    hasHoods: kind === 'city' || random() < 0.25,
    beam: pickOne(BEAM_COLORS, random),
    hasShop: random() < 0.8,
  };
}
