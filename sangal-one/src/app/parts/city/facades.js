// SANGAL ONE · Former names for the facade kit in world/building-kit/. New places use placeTools() instead
import { parts } from '../parts';
import { createRandomFor } from '../../../shared/random';
import { BuildingKit } from '../../../world/building-kit/building-kit';
import { drawChurchWindow } from '../../../world/building-kit/church-window';
import { drawFacade } from '../../../world/building-kit/facade/facade';
import { FacadeDetail } from '../../../world/building-kit/facade/facade-detail';
import { createArch, createArchHole, createBoxes } from '../../../world/building-kit/part-shapes';
import { createPlacedSurface } from '../../../world/rendering/materials';
import { content, measured } from '../core/loaded-data';
import { game } from '../core/state';

export let cityKit, plaster, stoneWall, churchWall, whiteWall, paneMat, shopGlasses, shopGlass;
export let painted, flatColor, KIT;
let detail;

export const dice = createRandomFor;
export const placed = createPlacedSurface;
export const partGeo = createBoxes;
export const archShape = (w, h, path) => (path ? createArchHole(w, h) : createArch(w, h));
export const plasterTex = (grain, hasJoints) => cityKit.plasters.get(grain, !!hasJoints);
export const signMat = (text, color, textColor) => cityKit.signs.get(text, color, textColor);
// Some houses store their own pictures as motif[name + ground + ink]
export const motif = new Proxy((...look) => cityKit.motifs.get(...look), {
  set(_target, key, material) {
    cityKit.motifs.add(key, '', '', material);
    return true;
  },
});

export const put = (kind, x, y, z, turn, w, h, d, color, tilt = 0) =>
  game.batch.part(kind, [x, y, z], [w, h, d], [turn, tilt], color);
export const churchWindow = (x, y, z, turn, w, h) => drawChurchWindow(game.batch, [x, y, z], turn, [w, h]);

export const detailScale = {
  get value() {
    return detail.scale;
  },
  set value(scale) {
    detail.scale = scale;
  },
};
export const buildFacades = () => detail.addTo(parts.renderer.S, game.batch, KIT);
export const facadeDetail = () => detail.update(parts.renderer.C.position);

// Houses in the former scripts use short names. Only names that are there are translated
const NAMES = {
  w: 'windowWidth',
  h: 'windowHeight',
  hood: 'hasHoods',
  shop: 'hasShop',
  own: 'isOwn',
  band: 'hasBands',
  mural: 'hasMural',
  attic: 'hasAttic',
};
const ROOFS = { walm: 'hip', balkon: 'balcony', flach: 'flat' };
const readOriel = ({ W: width, wins: windows, spire: hasSpire, roof, ...oriel }) => ({
  ...oriel,
  width,
  windows,
  hasSpire,
  roof: ROOFS[roof] ?? 'bell',
});
export function readFormerLook({ oriel, ...look }) {
  const renamed = Object.fromEntries(
    Object.entries(look).map(([name, value]) => [NAMES[name] ?? name, value]),
  );
  return oriel ? { ...renamed, oriel: readOriel(oriel) } : renamed;
}

export function facade(x, z, u, v, eave, _direction, st, side, shopKey, mayHaveShop = true) {
  const { base = 0, ridge, street, raised, bare, main, tiled, corner } = side;
  const wall = {
    from: { x, z },
    to: { x: u, z: v },
    base,
    eave,
    ridge,
    isAtStreet: !!street,
    isRaised: !!raised,
    isBare: bare,
    isMain: main,
    hasTiles: tiled,
    corner,
    shopKey,
    mayHaveShop,
  };
  drawFacade(cityKit, game.batch, wall, st);
}

export function setup() {
  const { signs = {}, trades } = content.oldTownShops;
  cityKit = new BuildingKit(parts.renderer.rand, { signs, trades, kinds: measured.names.kinds });
  detail = new FacadeDetail(parts.levels.DETAIL);
  KIT = cityKit.parts;
  ({ plaster, stoneWall, churchWall, whiteWall, painted } = cityKit.materials);
  ({ pane: paneMat, plain: flatColor, shopWindows: shopGlasses } = cityKit.materials);
  shopGlass = shopGlasses[0];
}
