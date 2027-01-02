import { drawMeasuredRoof } from '../place-kit/measured-walls';
import { ribbonWindow, type Facade } from './facade';
import { facadesOf, type Site } from './site';

/** Library of 1989: dark quartzite slabs and ribbon windows */
function drawLibraryWall(facade: Facade, site: Site): void {
  const { length, base, eave } = facade;
  facade.skin([base, eave + 0.5], {
    material: site.materials.slabs,
    color: 0xffffff,
    out: 0.08,
    across: 4.6,
  });
  facade.put('part', [0, eave + 0.5, 0.1], [length + 0.2, 0.2, 0.5], 0x3a3632);
  if (length < 10) return;
  const width = length * 0.62;
  ribbonWindow(facade, eave - 2.1, [width, 1.5], { fieldM: 1.5, middle: -length * 0.1 });
  if (eave - base > 6.5)
    ribbonWindow(facade, eave - 5.6, [width, 1.5], { fieldM: 1.5, middle: length * 0.08 });
  facade.put('part', [length * 0.36, (base + eave) / 2, 0.05], [0.9, eave - base, 0.12], 0x23211f);
}

/** One of the stacked glass cubes between two heights */
function drawGlassBox(facade: Facade, site: Site, [low, high]: readonly [number, number]): void {
  const { length, base } = facade;
  const repeats = Math.max(1, Math.round(length / 10));
  site.faces.quad(
    site.materials.squareGlass,
    0xffffff,
    [
      facade.at(-length / 2, low - base, 0.07),
      facade.at(length / 2, low - base, 0.07),
      facade.at(length / 2, high - base, 0.07),
      facade.at(-length / 2, high - base, 0.07),
    ],
    [
      [0, 0],
      [repeats, 0],
      [repeats, 0.5],
      [0, 0.5],
    ],
  );
  facade.put('part', [0, high, 0.05], [length + 0.1, 0.34, 0.3], 0xf4f6f4);
}

/** Square of 2022: glass cubes of 10 m, stepped back towards the top */
function drawSquareWall(facade: Facade, site: Site): void {
  const { length, base, eave } = facade;
  const repeats = Math.max(1, Math.round(length / 10));
  if (length < 3) {
    facade.skin([base, eave], { material: site.materials.plaster, color: 0xf1f4f2 });
    return;
  }
  for (let floor = 70.5; floor < eave - 1; floor += 4.95) {
    const low = floor < 71 ? base : Math.max(base, floor);
    const high = Math.min(eave, floor + 4.95);
    if (!(high < low + 1)) drawGlassBox(facade, site, [low, high]);
  }
  for (let i = 0; i <= repeats; i++)
    facade.put(
      'part',
      [-length / 2 + (i * length) / repeats, (base + eave) / 2, 0.05],
      [0.2, eave - base, 0.3],
      0xf4f6f4,
    );
}

/** Library with two glass pyramids on the roof, and the Square beside it */
export function drawLibraryAndSquare(site: Site): void {
  for (const facade of facadesOf(site, '43334440')) drawLibraryWall(facade, site);
  drawMeasuredRoof(site.tile, '43334440', site.faces, (normal) =>
    normal[1] < 0.93 && normal[1] > 0.2 ? [site.materials.glass, 0xa8dcd6, 1.4] : null,
  );
  for (const facade of facadesOf(site, '916392204')) drawSquareWall(facade, site);
}
