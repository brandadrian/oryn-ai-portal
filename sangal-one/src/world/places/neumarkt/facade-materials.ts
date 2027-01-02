import type { Material } from 'three';
import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import { colorNumber } from '../../building-kit/wall-frame';
import { createSurface } from '../../rendering/materials';

/** Look of one building, as its content describes it */
export type Facade = NeumarktContent['facades'][string];

/** Surfaces of one building of the shopping centre */
export interface FacadeMaterials {
  /** Coloured glass in front of the closed parts */
  panel: Material;
  /** Light metal profiles between the panels */
  line: Material;
  /** Posts between the windows */
  post: Material;
  groundFloor: Material;
  frame: Material;
  roof: Material;
  roofBox: Material;
  /** Clear glass of the shops, the goods stand behind it */
  shopGlass: Material;
}

const SHOP_GLASS = 0xb9d2d8;

function createShopGlass(): Material {
  const glass = createSurface(null, SHOP_GLASS);
  glass.roughness = 0.12;
  glass.transparent = true;
  glass.opacity = 0.16;
  glass.depthWrite = false;
  return glass;
}

export function createFacadeMaterials(facade: Facade): FacadeMaterials {
  const panel = createSurface(null, colorNumber(facade.panelColor));
  panel.roughness = 0.34;
  const line = createSurface(null, colorNumber(facade.lineColor));
  line.roughness = 0.45;
  return {
    panel,
    line,
    post: createSurface(null, colorNumber(facade.postColor)),
    groundFloor: createSurface(null, colorNumber(facade.groundFloorColor)),
    frame: createSurface(null, colorNumber(facade.frameColor)),
    roof: createSurface(null, colorNumber(facade.roofColor)),
    roofBox: createSurface(null, colorNumber(facade.roofBoxColor)),
    shopGlass: createShopGlass(),
  };
}
