import type { MeshStandardMaterial } from 'three';
import { paintTexture, type Context } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import type { Picture, PictureArea } from '../picture-area';
import { GoodsBrush } from './goods-brush';
import {
  paintClothes,
  paintCosmetics,
  paintEyewear,
  paintJewellery,
  paintOutdoor,
  paintShoes,
  paintSports,
} from './goods-fashion';
import { paintCoffee, paintGroceries, paintPastry } from './goods-food';
import { paintBooks, paintElectronics, paintGifts, paintPhones, paintToys } from './goods-home';

const CELL_PX = 256;
const COLUMNS = 4;
const ROWS = 4;
/** Keeps the neighbouring picture out when the sheet is scaled down */
const MARGIN = 0.004;

const PAINTERS = {
  shoes: paintShoes,
  clothes: paintClothes,
  coffee: paintCoffee,
  pastry: paintPastry,
  cosmetics: paintCosmetics,
  phones: paintPhones,
  eyewear: paintEyewear,
  jewellery: paintJewellery,
  gifts: paintGifts,
  books: paintBooks,
  sports: paintSports,
  groceries: paintGroceries,
  toys: paintToys,
  electronics: paintElectronics,
  outdoor: paintOutdoor,
  empty: paintEmptyShop,
};
export type Goods = keyof typeof PAINTERS;
const GOODS = Object.keys(PAINTERS) as Goods[];

/** The displays of all shop windows on one sheet, so that they cost one draw call. */
export class GoodsDisplay {
  readonly material: MeshStandardMaterial;

  constructor() {
    this.material = createPlacedSurface(
      paintTexture(COLUMNS * CELL_PX, ROWS * CELL_PX, (context) => {
        for (const [index, name] of GOODS.entries()) paintCell(context, index, PAINTERS[name]);
      }),
    );
    this.material.roughness = 0.4;
  }

  pictureOf(goods: Goods): Picture {
    return { material: this.material, area: goodsArea(goods) };
  }
}

export function goodsArea(goods: Goods): PictureArea {
  const index = Math.max(0, GOODS.indexOf(goods));
  const left = (index % COLUMNS) / COLUMNS;
  const top = 1 - Math.floor(index / COLUMNS) / ROWS;
  return {
    left: left + MARGIN,
    right: left + 1 / COLUMNS - MARGIN,
    top: top - MARGIN,
    bottom: top - 1 / ROWS + MARGIN,
  };
}

function paintCell(context: Context, index: number, paint: (brush: GoodsBrush) => void): void {
  context.save();
  context.translate((index % COLUMNS) * CELL_PX, Math.floor(index / COLUMNS) * CELL_PX);
  context.beginPath();
  context.rect(0, 0, CELL_PX, CELL_PX);
  context.clip();
  const brush = new GoodsBrush(context);
  paintBackground(brush);
  paint(brush);
  context.restore();
}

function paintBackground(brush: GoodsBrush): void {
  const { context } = brush;
  const light = context.createLinearGradient(0, 0, 0, CELL_PX);
  light.addColorStop(0, '#8d8068');
  light.addColorStop(1, '#4a4238');
  context.fillStyle = light;
  context.fillRect(0, 0, CELL_PX, CELL_PX);
  for (const x of [45, 128, 211]) {
    const glow = context.createRadialGradient(x, 12, 2, x, 12, 90);
    glow.addColorStop(0, '#ffe9bccc');
    glow.addColorStop(1, '#ffe9bc00');
    context.fillStyle = glow;
    context.fillRect(x - 90, 0, 180, 110);
  }
  brush.box(0, 236, CELL_PX, 20, '#6b5a46');
}

/** A closed shop: the glass is covered with white paper from the inside. */
function paintEmptyShop(brush: GoodsBrush): void {
  const { context } = brush;
  brush.box(0, 0, CELL_PX, CELL_PX, '#d9d5cb');
  for (const x of [64, 128, 192]) brush.box(x, 0, 2, CELL_PX, '#bdb8ac');
  brush.box(78, 84, 100, 70, '#ffffff');
  context.fillStyle = '#3a342c';
  context.font = 'bold 15px Georgia';
  context.textAlign = 'center';
  context.fillText('Geschlossen', 128, 114);
  context.font = '11px Georgia';
  context.fillText('Danke für Ihre Treue', 128, 134);
}
