import { SphereGeometry } from 'three';
import type { OldTownSite } from '../old-town-site';
import { drawCornerHouses } from './corner-houses';
import { drawFalkenDrogerie } from './falken-drogerie';
import { Gables } from './gables';
import { drawMarktgasse } from './marktgasse';
import { addOrielPanels } from './oriel-panels';
import { splitWalls } from './split-walls';
import { drawKugelgasse, drawTurmgasse } from './turm-and-kugelgasse';
import { drawZeughausgasse } from './zeughausgasse';

/**
 * Details of the lanes east of the Marktgasse that the facade kit does not draw: Marktgasse, Turmgasse,
 * Kugelgasse, Zeughausgasse, Goliathgasse, Metzgergasse and Engelgasse. Splits rows of houses first.
 */
export function drawEastLanes(site: OldTownSite): void {
  splitWalls(site);
  addOrielPanels(site.tools);
  const { parts, materials } = site.tools.kit;
  parts.kugel = [new SphereGeometry(0.5, 10, 7), materials.plain];
  parts.laub = [site.tools.shapes.leaf, materials.plain];
  const gables = new Gables(site.tools);
  drawMarktgasse(site);
  drawTurmgasse(site);
  drawKugelgasse(site, gables);
  drawZeughausgasse(site, gables);
  drawFalkenDrogerie(site, gables);
  drawCornerHouses(site, gables);
}
