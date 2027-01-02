import type { MeasuredWall } from '../measured-city';
import { drawCornerTowers } from './tower-list';
import { drawChocolaterie, drawPelikan, drawSteppedGable } from './house-fronts';
import { addOrielPanels } from './oriel-panels';
import { splitPartHouses } from './part-houses';
import { findRoofTriangles, moveFacadesForward } from './roof-edges';
import { drawTimberAndArches } from './timber-and-arches';
import { TowerBodies } from './tower-bodies';
import { drawGreifMural, drawWallLettering } from './wall-paintings';
import type { WestSite } from './west-site';

/** Houses at the Oberer Graben whose walls graben.js draws by hand */
const GRABEN_HOUSES = [
  '117856059',
  '117856083',
  '1344773920',
  '1344773919',
  '1344773918',
  '1285',
  '1066',
  '117856053',
];

/** Takes the walls at the Oberer Graben out of the measured houses, graben.js draws them */
function takeGrabenWalls(site: WestSite): Record<string, MeasuredWall[]> {
  const graben: Record<string, MeasuredWall[]> = {};
  for (const house of site.city.houses) {
    const id = house[0];
    const isGraben = (wall: MeasuredWall) =>
      !wall[10] && (GRABEN_HOUSES.includes(id) || (id === '290512538' && wall[0] < -198));
    for (const wall of house[6]) if (isGraben(wall)) (graben[id] ??= []).push(wall);
    house[6] = house[6].filter((wall) => !isGraben(wall));
  }
  return graben;
}

/**
 * Details of the lanes west of the Marktgasse that the facade kit does not draw: part houses, corner towers,
 * timber framing, arches, lettering and murals. Returns the walls that graben.js draws.
 */
export function drawWestLanes(site: WestSite): Record<string, MeasuredWall[]> {
  splitPartHouses(site);
  const triangles = findRoofTriangles(site.city);
  moveFacadesForward(site.city, triangles, site.walls, (id) => id in site.westLanes);
  drawTimberAndArches(site, triangles);
  const bodies = new TowerBodies();
  drawCornerTowers(site.batch, bodies);
  drawSteppedGable(site);
  drawPelikan(site);
  drawChocolaterie(site);
  addOrielPanels(site.tools);
  drawWallLettering(site);
  drawGreifMural(site);
  bodies.addTo(site.scene, site.tools.kit.materials.painted);
  return takeGrabenWalls(site);
}
