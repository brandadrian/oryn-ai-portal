import { drawPassage } from './karlstor-passage';
import { drawRelief } from './karlstor-relief';
import { drawInnerSide, drawOuterSide } from './karlstor-walls';
import type { MarketMaterials } from './market-materials';
import type { MarketSite } from './market-site';

/** Karlstor: quarry stone, pointed arch, relief and the steps to the Moosbruggstrasse */
export function drawKarlstor(
  site: MarketSite,
  materials: Pick<MarketMaterials, 'rubble' | 'slateRoof'>,
): void {
  drawInnerSide(site);
  drawRelief(drawOuterSide(site));
  drawPassage(site, materials);
}
