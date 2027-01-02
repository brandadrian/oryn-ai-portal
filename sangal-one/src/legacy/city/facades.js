// SANGAL ONE · Former names for the facade kit in world/building-kit/. New places use placeTools() instead
import { createRandomFor } from '../../shared/random';
import { BuildingKit } from '../../world/building-kit/building-kit';
import { drawChurchWindow } from '../../world/building-kit/church-window';
import { drawFacade } from '../../world/building-kit/facade/facade';
import { FacadeDetail } from '../../world/building-kit/facade/facade-detail';
import { createHouseStyle } from '../../world/building-kit/house-style';
import { createArch, createArchHole, createBoxes } from '../../world/building-kit/part-shapes';
import { createPlacedSurface } from '../../world/rendering/materials';
import { content, measured } from '../core/loaded-data.js';
import { DETAIL } from '../core/quality/levels.js';
import { C, S, rand } from '../core/renderer.js';
import { game } from '../core/state.js';

export let cityKit, plaster, stoneWall, churchWall, whiteWall, paneMat, shopGlasses, shopGlass;
export let painted, flatColor, KIT;
let detail;

export const dice = createRandomFor;
export const placed = createPlacedSurface;
export const partGeo = createBoxes;
export const archShape = (w, h, path) => (path ? createArchHole(w, h) : createArch(w, h));
export const plasterTex = (grain, hasJoints) => cityKit.plasters.get(grain, !!hasJoints);
export const signMat = (text, color, textColor) => cityKit.signs.get(text, color, textColor);
export const releaseSigns = (isInUse) => cityKit.signs.release(isInUse);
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
export const buildFacades = () => detail.addTo(S, game.batch, KIT);
export const facadeDetail = () => detail.update(C.position);

export function houseStyle(id, isPlain) {
  const style = createHouseStyle(id, !!isPlain, cityKit.materials);
  const { random: r, windowWidth: w, windowHeight: h, hasHoods: hood, hasShop: shop } = style;
  return { ...style, r, w, h, hood, shop, of: (items) => items[Math.floor(r() * items.length)] };
}

const ROOFS = { walm: 'hip', balkon: 'balcony', flach: 'flat' };
const newOriel = ({ W: width, wins: windows, spire: hasSpire, roof, ...oriel }) => ({
  ...oriel,
  width,
  windows,
  hasSpire,
  roof: ROOFS[roof] ?? 'bell',
});
const newStyle = (st) => ({
  ...st,
  random: st.r,
  windowWidth: st.w,
  windowHeight: st.h,
  hasHoods: st.hood,
  hasShop: st.shop,
  isOwn: st.own,
  hasBands: st.band,
  hasMural: st.mural,
  hasAttic: st.attic,
  oriel: st.oriel && newOriel(st.oriel),
});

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
    corner: corner && { eave: corner.eave, hasWindow: corner.window },
    shopKey,
    mayHaveShop,
  };
  drawFacade(cityKit, game.batch, wall, newStyle(st));
}

export function setup() {
  const { signs = {}, trades } = content.oldTownShops;
  cityKit = new BuildingKit(rand, { signs, trades, kinds: measured.names.kinds });
  detail = new FacadeDetail(DETAIL);
  KIT = cityKit.parts;
  ({ plaster, stoneWall, churchWall, whiteWall, painted } = cityKit.materials);
  ({ pane: paneMat, plain: flatColor, shopWindows: shopGlasses } = cityKit.materials);
  shopGlass = shopGlasses[0];
}
