// SANGAL ONE · Former names for world/building-kit/shop-front/
import { parts } from '../parts';
import { drawPicture, drawWallPicture } from '../../../world/building-kit/picture-area';
import { goodsArea } from '../../../world/building-kit/shop-front/goods-display';
import { ShopFrontBuilder } from '../../../world/building-kit/shop-front/shop-front-builder';
import { SignSheet } from '../../../world/building-kit/sign-sheet';
import { colorNumber } from '../../../world/building-kit/wall-frame';
import { game } from '../core/state';

export let shopFronts, shopFrontBuilder;

function createSignSheet(widthPx, heightPx) {
  const sheet = new SignSheet(widthPx, heightPx);
  return {
    sheet,
    material: sheet.material,
    add: (key, width, height, draw) => sheet.add(key, [width, height], draw),
    addText: (sign) => sheet.addText(sign),
  };
}

export function setup() {
  shopFrontBuilder = new ShopFrontBuilder(parts.facades.cityKit);
  shopFronts = {
    build: (frame, front, { sheet }, isMain) =>
      shopFrontBuilder.draw(frame.wallFrame(), front, sheet, isMain),
    addBox: (frame, along, y, out, w, h, d, color, kind) =>
      frame.wallFrame().block([along, y, out], [w, h, d], color, kind),
    createSignSheet,
    texturedQuad: (material, corners, area) => drawPicture(game.batch, { material, area }, corners),
    wallPicture: (frame, material, area, along, y, w, h, out) =>
      drawWallPicture(frame.wallFrame(), { material, area }, [along, y, out], [w, h]),
    goodsMaterial: shopFrontBuilder.goods.material,
    goodsArea,
    colorNumber,
    fillBox(context, x, y, width, height, color) {
      context.fillStyle = color;
      context.fillRect(x, y, width, height);
    },
  };
}
