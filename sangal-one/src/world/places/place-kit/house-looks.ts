import type { HouseLookContent } from '../../../content/schemas/place-basics';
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
