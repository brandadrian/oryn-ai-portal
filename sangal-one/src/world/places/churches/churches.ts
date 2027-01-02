import type { ChurchesContent } from '../../../content/schemas/churches';
import type { PlaceTools } from '../../building-kit/place-tools';
import { ColoredFaces } from '../place-kit/colored-faces';
import type { Districts } from '../place-kit/district-tile';
import { setHouseLooks } from '../place-kit/house-looks';
import { drawMeasuredRoof, measuredWallsOf, type ChooseRoof } from '../place-kit/measured-walls';
import { tileKeyAt } from '../place-kit/place-surface';
import { createChurchMaterials, type ChurchMaterials } from './church-materials';
import { ChurchWall, type ChurchSite } from './church-wall';
import { chooseChristusRoof, drawChristusCrosses, drawChristusWall } from './christuskirche';
import { chooseLinsebuehlRoof, drawLinsebuehlCross, drawLinsebuehlWall } from './linsebuehl';
import { chooseLeonhardRoof, drawLeonhardSpire, drawLeonhardWall } from './st-leonhard';
import { chooseOtmarRoof, drawOtmarCrosses, drawOtmarWall } from './st-otmar';

interface ChurchDrawing {
  chooseRoof: (site: ChurchSite) => ChooseRoof;
  drawWall: (wall: ChurchWall) => void;
  drawTop: (site: ChurchSite) => void;
}

const DRAWINGS: Record<ChurchesContent['churches'][number]['name'], ChurchDrawing> = {
  'St. Leonhard': { chooseRoof: chooseLeonhardRoof, drawWall: drawLeonhardWall, drawTop: drawLeonhardSpire },
  Linsebühl: { chooseRoof: chooseLinsebuehlRoof, drawWall: drawLinsebuehlWall, drawTop: drawLinsebuehlCross },
  'St. Otmar': { chooseRoof: chooseOtmarRoof, drawWall: drawOtmarWall, drawTop: drawOtmarCrosses },
  Christuskirche: {
    chooseRoof: chooseChristusRoof,
    drawWall: drawChristusWall,
    drawTop: drawChristusCrosses,
  },
};

/** Churches outside the old town: walls and roofs from the survey, colours, windows, towers and tiles by hand. */
export function setUpChurches(tools: PlaceTools, districts: Districts, content: ChurchesContent): void {
  setHouseLooks(districts.houseLooks, content.houseLooks);
  let materials: ChurchMaterials | undefined;
  for (const { name, house, at } of content.churches) {
    const drawing = DRAWINGS[name];
    districts.onTile(tileKeyAt(at.x, at.z), (tile, group, batch) => {
      const faces = new ColoredFaces();
      materials ??= createChurchMaterials(tools.kit, tools.random);
      const site: ChurchSite = { batch, faces, materials };
      drawMeasuredRoof(tile, house, faces, drawing.chooseRoof(site));
      for (const wall of measuredWallsOf(tile, house)) drawing.drawWall(new ChurchWall(wall, site));
      drawing.drawTop(site);
      faces.addTo(group, false);
    });
  }
}
