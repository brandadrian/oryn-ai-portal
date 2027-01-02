// SANGAL ONE · Houses of content/schemas/district-houses.ts with the former names of QUARTER_HOUSES
import { colorNumber } from '../../../world/building-kit/wall-frame';

const NAMES = {
  color: 'wall',
  roofColor: 'roof',
  looksLike: 'as',
  windowWidth: 'w',
  windowHeight: 'h',
  isOwn: 'own',
  hasShop: 'shop',
  hasHoods: 'hood',
  width: 'W',
};
const ROOFS = { hip: 'walm', bell: 'glocke', balcony: 'balkon', flat: 'flach' };
const COLORS = new Set(['color', 'stone', 'roofColor', 'shutter', 'body', 'trim']);

const withFormerNames = (look) =>
  Object.fromEntries(
    Object.entries(look).map(([name, value]) => [
      NAMES[name] ?? name,
      COLORS.has(name) && typeof value === 'string' ? colorNumber(value) : value,
    ]),
  );

export function formerDistrictHouse({ oriel, ...house }) {
  const former = withFormerNames(house);
  if (oriel) former.oriel = { ...withFormerNames(oriel), roof: ROOFS[oriel.roof] };
  return former;
}
