import type { HouseLookContent } from '../../../content/schemas/place-basics';
import type { DistrictHouseContent } from '../../../content/schemas/district-houses';
import { optionalColor, withoutGaps } from '../../building-kit/house-look';
import { colorNumber } from '../../building-kit/wall-frame';
import type { QuarterLook } from '../../city/district/district-style';
import type { HouseLook } from './district-tile';

/** The number of a colour such as #a1b2c3, exactly as written */
export const hexNumber = (color: string): number => parseInt(color.slice(1), 16);

/** Sets the looks of measured houses. Only the given values are set, as the former scripts did. */
export function setHouseLooks(looks: Record<string, HouseLook>, content: readonly HouseLookContent[]): void {
  for (const { house, hide, wall, roof } of content) {
    const look: HouseLook = {};
    if (hide) look.hide = true;
    if (wall) look.wall = hexNumber(wall);
    if (roof) look.roof = hexNumber(roof);
    looks[house] = look;
  }
}

/** A house of content/schemas/district-houses.ts. What is missing stays missing, so that it does not hide the invented style. */
export function readDistrictHouse(content: DistrictHouseContent): HouseLook {
  const { color, roofColor, oriel, ...house } = content;
  return withoutGaps({
    ...house,
    wall: optionalColor(color),
    roof: optionalColor(roofColor),
    stone: optionalColor(house.stone),
    shutter: house.shutter === null ? null : optionalColor(house.shutter),
    oriel: oriel && {
      ...oriel,
      body: colorNumber(oriel.body),
      trim: colorNumber(oriel.trim),
      roofColor: colorNumber(oriel.roofColor),
    },
  });
}

/** Divides the look into what the walls and the roof need and what the facade needs. */
export function toQuarterLook({ hide, wall, roof, shingle, ...style }: HouseLook): QuarterLook {
  return {
    isHidden: Boolean(hide),
    wallColor: wall,
    roofColor: roof,
    hasShingles: Boolean(shingle),
    style,
  };
}
