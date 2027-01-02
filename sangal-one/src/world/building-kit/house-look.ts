import type { HouseContent } from '../../content/schemas/houses';
import type { OldTownHouseContent } from '../../content/schemas/old-town-houses';
import type { HouseStyle, OrielLook } from './house-style';
import { colorNumber } from './wall-frame';

/** What is known about a house. Everything that is missing is taken from its invented style. */
export type HouseLook = Partial<Omit<HouseStyle, 'random' | 'wall' | 'base'>> & {
  address?: string | undefined;
  color: number;
  baseColor?: number | undefined;
  face?: [number, number] | undefined;
  hasTurret?: boolean | undefined;
};

/** A colour that may be missing, as a number */
export const optionalColor = (color: string | undefined) =>
  color === undefined ? undefined : colorNumber(color);

/** Leaves out everything that is missing, so that it does not hide the invented value. */
export function withoutGaps<Look extends object>(look: Look): Look {
  return Object.fromEntries(Object.entries(look).filter(([, value]) => value !== undefined)) as Look;
}

/** Colours as numbers, the way Three.js needs them. Signs keep theirs as text for the canvas. */
export function readHouseLook(content: HouseContent | OldTownHouseContent): HouseLook {
  const { oriel, ...house } = content;
  return withoutGaps({
    ...house,
    color: colorNumber(house.color),
    baseColor: optionalColor(house.baseColor),
    stone: optionalColor(house.stone),
    sash: optionalColor(house.sash),
    shutter: optionalColor(house.shutter),
    beam: optionalColor(house.beam),
    dormerColor: optionalColor(house.dormerColor),
    awning: optionalColor(house.awning),
    oriel: oriel && readOriel(oriel),
  });
}

function readOriel(oriel: NonNullable<HouseContent['oriel']>): OrielLook {
  return withoutGaps({
    ...oriel,
    body: colorNumber(oriel.body),
    trim: optionalColor(oriel.trim),
    accent: optionalColor(oriel.accent),
    console: optionalColor(oriel.console),
    sash: optionalColor(oriel.sash),
    roofColor: optionalColor(oriel.roofColor),
  });
}
