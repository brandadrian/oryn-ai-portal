import type { Material } from 'three';
import { createPlacedSurface } from '../../../rendering/materials';
import type { PlaceTools } from '../../../building-kit/place-tools';
import type { MarketMaterials } from './market-materials';

/** A measured house that gets other surfaces or a facade of its own instead of the one of the kit */
export interface OwnFacade {
  wall?: Material;
  roof?: Material;
  /** Drawn by hand, the kit leaves its facade out */
  isOwn?: boolean;
  /** The whole house is drawn by hand, nothing of the survey is used here */
  isHandBuilt?: boolean;
  /** Drawn after the facade photos, the walls away from the square still come from the kit */
  isAtSquare?: boolean;
  /** Roof of the tower */
  spire?: Material;
}

/** Key is the number of the house, or number and rounded x of a part house such as 131608031:147 */
export type OwnFacades = Record<string, OwnFacade>;

/** Houses at the square after the photos of their facades */
const AT_SQUARE = [
  '311107335',
  '309961308',
  '309961306',
  '311104310',
  '311104322',
  '311104323',
  '311104318',
  '311073801',
  '311073803',
  '311073818',
  '310025500',
  '310025494',
  '310025498',
  '314260161',
  '404572017',
  '431464607',
  '1066',
  '1285',
];

/** Houses of the market square and the Bohl with their own facades from market.js */
export function createOwnFacades(tools: PlaceTools, materials: MarketMaterials): OwnFacades {
  const plaster = (grain: number, color: number, hasJoints = false) =>
    createPlacedSurface(tools.kit.plasters.get(grain, hasJoints), color);
  const { rubble, slateRoof, sandstone, slate } = materials;
  return {
    33118382: { wall: plaster(12, 0xf1eadb), roof: slateRoof, isOwn: true },
    99877754: { wall: tools.kit.materials.whiteWall, isOwn: true },
    '131608031:147': { wall: rubble, roof: slateRoof, isOwn: true },
    131608031: { roof: slateRoof },
    131608045: { roof: slateRoof },
    131608040: { roof: slateRoof },
    314260160: { wall: sandstone, isOwn: true },
    309961305: { wall: plaster(14, 0xf1ebdc), isOwn: true },
    ...Object.fromEntries(AT_SQUARE.map((id) => [id, { isOwn: true, isAtSquare: true }])),
    '311104323:-132': { wall: plaster(16, 0xf1e3b3), isOwn: true, isAtSquare: true },
    '311073801:-149': { wall: plaster(16, 0xb3b4a7), isOwn: true, isAtSquare: true },
    310560133: { isOwn: true },
    '310025494:-40': { wall: plaster(16, 0xe3e6e5), isOwn: true, isAtSquare: true },
    // From oldtown-details.js: UBS palace, office building at the Broderbrunnen, Textilmuseum; St. Mangen with a green grey spire
    290512542: { wall: plaster(20, 0xb9b1a1, true), roof: slate, isOwn: true },
    295062461: { wall: createPlacedSurface(null, 0xd9dcdc), isOwn: true },
    295062463: { wall: plaster(16, 0xbd7c5e), roof: slate, isOwn: true },
    109648925: { wall: plaster(14, 0xf1eee6), spire: plaster(18, 0x5c7268) },
    // Roter Platz and surroundings
    145470796: { wall: plaster(16, 0xb9b4ac), isOwn: true },
    // Kantonalbank, see places/kantonalbank
    145470766: { isHandBuilt: true },
    1527: { wall: plaster(12, 0xd3d4d5), isOwn: true },
  };
}

/** Blumenbergplatz: brick and dark tiles. Palace, Blumenbergplatz 5/7 and 9 in blumenbergplatz.js, Grabenhalle in grabenhalle.js */
export function addBlumenbergplatz(
  tools: PlaceTools,
  facades: OwnFacades,
  { brick, darkTiles, slateRoof }: { brick: Material; darkTiles: Material; slateRoof: Material },
): void {
  const plaster = (grain: number, color: number, hasJoints = false) =>
    createPlacedSurface(tools.kit.plasters.get(grain, hasJoints), color);
  Object.assign(facades, {
    396544239: { wall: brick, roof: slateRoof },
    396544235: { wall: brick, roof: slateRoof },
    396544237: { roof: darkTiles },
    311104321: { roof: darkTiles },
    424712634: { wall: plaster(22, 0xc2beb2, true), roof: darkTiles, isOwn: true },
    308388005: { wall: plaster(14, 0xf0e6cd), roof: darkTiles, isOwn: true },
    308388007: { wall: plaster(12, 0xaab7c2), isOwn: true },
    308388008: { wall: plaster(20, 0xa39c90, true), roof: darkTiles, isOwn: true },
  });
}
