import { drawBank } from './bank';
import { drawBohl1Arcade } from './bohl1-arcade';
import { drawBohl1Front } from './bohl1-front';
import { drawBohl1Tower } from './bohl1-tower';
import { drawBohl11, drawSchwertgasse1 } from './bohl11';
import { drawBohl17 } from './bohl17';
import { drawBohl2 } from './bohl2';
import { drawBohl4 } from './bohl4';
import { drawBohl6 } from './bohl6';
import { drawBohl9 } from './bohl9';
import { drawHelvetia } from './graben3';
import { drawHecht, drawHotelName } from './hecht';
import { drawKarlstor } from './karlstor';
import { drawRietmann } from './marktgasse3';
import { drawMarktplatz25 } from './marktplatz25';
import type { MarketMaterials } from './market-materials';
import { drawMarketStalls, type StreetProps } from './market-stalls';
import type { MarketSite } from './market-site';
import { drawNeugasse2 } from './neugasse2';
import { drawNorthSide } from './north-side';
import { createPhotoKit, type MarketFacades, type PhotoKit } from './photo-kit';
import { drawRondelle } from './rondelle';
import { drawStopRoof } from './stop-roof';
import { drawStopThings } from './stop-things';
import { drawBellLanterns, drawSignposts } from './street-things';
import { drawTracks } from './tracks';
import { drawVadian } from './vadian';
import { drawWaaghaus } from './waaghaus';

/** Fronts drawn after the photos of the city */
function drawPhotoFronts(photo: PhotoKit): void {
  for (const draw of [
    drawNorthSide,
    drawBohl1Front,
    drawBohl1Arcade,
    drawBohl1Tower,
    drawBohl9,
    drawBohl11,
    drawSchwertgasse1,
    drawBohl6,
    drawBohl4,
    drawBohl2,
    drawRietmann,
    drawNeugasse2,
    drawMarktplatz25,
    drawHelvetia,
  ])
    draw(photo);
}

export interface MarketSquare {
  /**
   * Draws the walls that the photo fronts do not cover with the building kit. `draw` gets the fronts,
   * the former script knows the styles of the houses.
   */
  drawRestWalls: (fronts: PhotoKit['fronts']) => void;
  materials: Pick<MarketMaterials, 'rubble' | 'slateRoof'>;
  /** Plaster, stains and lit windows of the fronts */
  facades?: MarketFacades;
}

/** Marktplatz, Bohl, Waaghaus and Karlstor. Returns what is drawn later with the street furniture. */
export function drawMarketSquare(
  site: MarketSite,
  { materials, drawRestWalls, facades }: MarketSquare,
): (props: StreetProps) => void {
  drawWaaghaus(site);
  drawKarlstor(site, materials);
  drawBank(site);
  drawBohl17(site, site.city.wallOf('309961305'));
  drawHecht(site);
  drawHotelName(site);
  const photo = createPhotoKit(site, materials.slateRoof, facades);
  drawPhotoFronts(photo);
  drawRestWalls(photo.fronts);
  const clearPavilion = drawRondelle(photo);
  drawBellLanterns(site);
  drawSignposts(photo);
  drawTracks(site);
  drawStopRoof(site);
  drawStopThings(site);
  drawVadian(site);
  return (props) => {
    clearPavilion();
    drawMarketStalls(site, props);
    site.lumps.addTo(site.scene, site.tools.kit.materials.plain);
  };
}
