import { CylinderGeometry } from 'three';
import type { CultureMuseumContent } from '../../../../content/schemas/landmarks';
import type { Facade } from '../facade';
import { facadesOf, type Site } from '../site';
import { drawMuseumFront, drawStoneWindow } from './museum-front';
import { readColors, SHAFT, type MuseumColors } from './museum-look';
import { drawMuseumTerrace } from './museum-terrace';

const SHAFT_SIDES = 14;
const SIDE_EAVES_M = 1.1;
const LOWEST_WINDOW_M = 1.8;

const isFront = ({ wall }: Facade, [x, z]: readonly [number, number]): boolean =>
  Math.hypot(wall.from.x - x, wall.from.z - z) < 1;

/** Round shaft that becomes a little thinner towards the top */
function addShaft({ tools }: Site): void {
  const { parts, materials } = tools.kit;
  parts[SHAFT] ??= [new CylinderGeometry(0.43, 0.5, 1, SHAFT_SIDES), materials.plain];
}

/** The other walls: a base of stone, white plaster and two rows of windows */
function drawSide(
  facade: Facade,
  site: Site,
  { heights, axisM }: CultureMuseumContent,
  colors: MuseumColors,
): void {
  const { base, eave, length } = facade;
  const { rustication, plaster } = site.materials;
  facade.skin([base, heights.floor], {
    material: rustication,
    color: colors.base,
    out: 0.12,
    across: 2.6,
    up: 1.3,
  });
  facade.skin([heights.floor, eave], { material: plaster, color: colors.plaster });
  facade.cornice(eave - 0.1, 0.24, SIDE_EAVES_M, colors.gutter);
  if (length < axisM) return;
  for (const side of [-1, 1])
    facade.put(
      'part',
      [side * (length / 2 - 0.5), (heights.floor + eave) / 2, 0.14],
      [1, eave - heights.floor, 0.14],
      colors.stone,
    );
  facade.row(
    axisM,
    (middle) => {
      drawStoneWindow(facade, [middle, heights.lowerWindow], 2.6, colors, false);
      if (eave > heights.upperWindow + LOWEST_WINDOW_M)
        drawStoneWindow(facade, [middle, heights.upperWindow], 2.3, colors, false);
    },
    2.6,
  );
}

/** Kulturmuseum of 1921: entrance front with six columns and terrace, plainer walls around it */
export function drawCultureMuseum(site: Site, museum: CultureMuseumContent): void {
  const colors = readColors(museum.colors);
  addShaft(site);
  for (const facade of facadesOf(site, museum.house)) {
    if (!isFront(facade, museum.frontFrom)) {
      drawSide(facade, site, museum, colors);
      continue;
    }
    drawMuseumFront(facade, site, museum, colors);
    drawMuseumTerrace(facade, site, museum, colors);
  }
}
