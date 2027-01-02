import type { Facade } from './facade';
import type { CitySite } from './site';
import { CREAM, drawRing, LIGHT, SHADE } from './tonhalle-kit';
import { drawClassicWindow } from './windows';

/** Glass roof of the terrace towards the park */
function drawTerraceRoof(facade: Facade, site: CitySite): void {
  const { base, eave } = facade;
  facade.skin([base, eave], { material: site.materials.plaster, color: CREAM });
  facade.row(
    3.2,
    (middle) => {
      for (const side of [-0.7, 0.7])
        drawClassicWindow(facade, [middle + side, (base + eave) / 2 + 0.3], [1.1, 2], { color: SHADE });
    },
    1,
  );
  facade.cornice(eave - 0.15, 0.35, 0.4, CREAM);
}

function drawBase(facade: Facade, site: CitySite): void {
  const { base, eave, length, wall } = facade;
  const { plaster, rustication } = site.materials;
  facade.skin([Math.max(base, wall.isRaised ? base : base + 1), eave], { material: plaster, color: CREAM });
  if (!wall.isRaised) {
    facade.skin([base, base + 1], { material: rustication, color: SHADE, out: 0.16, across: 2.6, up: 1.3 });
    const top = Math.min(eave, -0.6);
    facade.skin([base + 1, top], { material: rustication, color: 0xf4ecdc, out: 0.1, across: 2.6, up: 1.3 });
    if (eave > 0) facade.cornice(-0.5, 0.35, 0.4, CREAM);
  }
  facade.cornice(eave - 0.5, 0.3, 0.35, SHADE);
  facade.cornice(eave - 0.1, 0.4, 0.75, CREAM);
  if (length < 2.5 || !(eave > 3)) return;
  const low = Math.max(base, -0.3);
  for (const side of [-1, 1])
    facade.put(
      'part',
      [side * (length / 2 - 0.35), (low + eave - 0.5) / 2, 0.16],
      [0.6, eave - 0.5 - low, 0.3],
      SHADE,
    );
}

/** Low front wing with the canopy of the terrace */
function drawWing(facade: Facade, site: CitySite): void {
  const { base, eave, length } = facade;
  facade.row(2.6, (middle) => {
    facade.put('pane', [middle, (base + eave) / 2, 0.18], [2.2, eave - base - 0.8, 1], 0xc4d0d4);
    facade.put('part', [middle - 1.3, (base + eave) / 2, 0.2], [0.2, eave - base, 0.24], CREAM);
  });
  const y = eave + 0.1;
  site.faces.quad(site.materials.plaster, 0xfaf8f2, [
    facade.at(-length / 2, y - base, 0),
    facade.at(length / 2, y - base, 0),
    facade.at(length / 2, y - base - 1, 3.6),
    facade.at(-length / 2, y - base - 1, 3.6),
  ]);
  facade.put('part', [0, y - 1.1, 3.5], [length, 0.5, 0.1], 0xf6f3ea);
  for (const side of [-1, 0, 1])
    facade.put(
      'part',
      [side * (length / 2 - 0.2), (y - 1 + base) / 2, 3.4],
      [0.1, y - 1 - base, 0.1],
      0x55595a,
    );
}

/** Large arched window of the corner pavilions with a curved gable */
function drawPavilion(facade: Facade, site: CitySite): void {
  const { base, eave, length } = facade;
  drawRing(facade, [0, 2.6], [2.8, 4.4], true);
  drawClassicWindow(facade.shifted(0.12), [0, base + 2], [1.7, 2.9], { color: SHADE, style: 'bogen' });
  if (!(length < 8.8)) return;
  site.faces.quad(site.materials.plaster, CREAM, [
    facade.at(-length * 0.36, eave - base, 0.1),
    facade.at(length * 0.36, eave - base, 0.1),
    facade.at(length * 0.3, eave - base + 1.5, 0.1),
    facade.at(-length * 0.3, eave - base + 1.5, 0.1),
  ]);
  facade.put('sturz', [0, eave - 0.1, 0.05], [length * 0.72, length * 0.5, 2.4], LIGHT);
  facade.put('auge', [0, eave + 0.9, 0.14], [1.5, 1.2, 1], 0xb9c4c8);
  facade.put('augenring', [0, eave + 0.9, 0.1], [1.5, 1.2, 2], SHADE);
}

function drawRows(facade: Facade): void {
  const { base, length, wall } = facade;
  const front = facade.shifted(0.12);
  if (length > 12)
    facade.row(3.4, (middle) => {
      drawClassicWindow(facade, [middle, 3], [1.4, 2.8], { color: SHADE, style: 'sims' });
      drawClassicWindow(front, [middle, base + 2.6], [1.3, 2.2], { color: SHADE });
    });
  else if (length > 2.5 && !wall.isRaised) {
    drawClassicWindow(facade, [0, 3], [1, 1.9], { color: SHADE, style: 'sims' });
    drawClassicWindow(front, [0, base + 2.6], [0.9, 1.7], { color: SHADE });
  }
}

/** One measured wall of the hall */
export function drawHallWall(facade: Facade, site: CitySite): void {
  const { base, eave, length, wall } = facade;
  if (length < 1.5) return;
  if (wall.isRaised && base < 0) {
    drawTerraceRoof(facade, site);
    return;
  }
  drawBase(facade, site);
  if (length < 2.5) return;
  if (eave < 0) drawWing(facade, site);
  else if (wall.isRaised && length > 12)
    facade.row(3.5, (middle) => {
      drawRing(facade, [middle, (base + eave) / 2 - 0.1], [1.7, 2.9]);
    });
  else if (length > 6.5 && !wall.isRaised) drawPavilion(facade, site);
  else drawRows(facade);
}
