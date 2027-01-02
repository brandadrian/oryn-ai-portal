import type { OldTownLandmarksContent } from '../../../../content/schemas/old-town-landmarks';
import type { OldTownPavingContent } from '../../../../content/schemas/old-town-paving';
import type { EastSite } from '../east-tools';
import { removeFountain } from '../surveyed-houses';
import { drawWallFlags, drawWallLanterns } from './along-walls';
import { drawBearSquare } from './bear-square';
import { drawBroderFountain } from './broder-fountain';
import { drawBusinessHouse, drawTextileMuseum } from './museum-houses';
import { drawPaving } from './paving';
import { drawGallusFountain, drawWiboradaFountain } from './saint-fountains';
import { drawStMangen } from './st-mangen';
import { drawUbsPalace } from './ubs-palace';

/**
 * Details of the old town: paving, Bärenplatz, Broderbrunnen, Gallus- and Wiboradabrunnen,
 * St. Mangen, UBS palace, Textilmuseum, flags and wall lanterns. The order keeps the sequence of random numbers.
 */
export function drawOldTownDetails(
  site: EastSite,
  paving: OldTownPavingContent,
  landmarks: OldTownLandmarksContent,
): void {
  const { survey } = site.tools;
  drawPaving(site, paving);
  drawBearSquare(site, landmarks.bearSquare);
  for (const [fountain, draw] of [
    [landmarks.broderFountain, drawBroderFountain],
    [landmarks.gallusFountain, drawGallusFountain],
    [landmarks.wiboradaFountain, drawWiboradaFountain],
  ] as const) {
    removeFountain(survey, fountain.x, fountain.z);
    draw(site, fountain);
  }
  drawStMangen(site, landmarks.stMangen);
  drawUbsPalace(site, landmarks.ubsPalace);
  drawBusinessHouse(site, landmarks.businessHouse.houseId);
  drawTextileMuseum(site, landmarks.textileMuseum);
  drawWallFlags(site.tools, site.batch, landmarks.flags);
  drawWallLanterns(site.tools, site.batch, landmarks.lanterns);
}
