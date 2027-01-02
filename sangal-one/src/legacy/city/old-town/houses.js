// SANGAL ONE · Houses that are described by hand, with the former names. The houses themselves: content/2027/spisergasse.json
import { readHouseLook } from '../../../world/building-kit/house-look';
import { content } from '../../core/loaded-data.js';

export let HOUSES;
export const SLATE = 0x4a5054;
export const COPPER = 0x6fa08a;

const NAMES = {
  width: 'W',
  windows: 'wins',
  hasSpire: 'spire',
  windowWidth: 'w',
  windowHeight: 'h',
  hasHoods: 'hood',
  hasBands: 'band',
  hasMural: 'mural',
  hasShop: 'shop',
};
const ROOFS = { hip: 'walm', bell: 'glocke', balcony: 'balkon', flat: 'flach' };
const withFormerNames = (look) =>
  Object.fromEntries(Object.entries(look).map(([name, value]) => [NAMES[name] ?? name, value]));

/** Houses of a street file (schema: content/schemas/houses.ts) for the former scripts */
export function formerHouses({ houses }) {
  const former = {};
  for (const [id, house] of Object.entries(houses)) {
    const look = withFormerNames(readHouseLook(house));
    if (look.oriel)
      look.oriel = { ...withFormerNames(look.oriel), roof: ROOFS[look.oriel.roof] ?? look.oriel.roof };
    former[id] = look;
  }
  return former;
}

export function setup() {
  HOUSES = formerHouses(content.spisergasse);
}
