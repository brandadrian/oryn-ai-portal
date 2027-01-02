import { drawClinkerHouse } from './clinker-house';
import { drawConcreteFront } from './concrete-house';
import { drawRibbonFront, drawTowerFront } from './house-fronts';
import type { BankLetters } from './markings';
import { drawMetalHouse } from './metal-house';
import type { MeasuredCityWall } from '../measured-walls';
import type { LoungeSite } from './site';
import { EdgeFrame, drawShell, type LoungeWall } from './wall-edge';

/** Grey metal dress, clinker and the high building of the bank */
function drawTileHouses(site: LoungeSite, letters: BankLetters): void {
  const { batch, tile, surfaces, place } = site;
  const { buildings } = place;
  drawMetalHouse(site, letters);
  drawClinkerHouse(site, letters);
  for (const wall of drawShell(batch, tile, buildings.tower, [surfaces.concrete, surfaces.flatRoof])) {
    const frame = new EdgeFrame(batch, wall);
    drawTowerFront(batch, wall, frame.length > 9);
    if (frame.length > 3 && frame.length < 5)
      frame.board(
        letters.get(buildings.bankSign),
        [frame.length / 2, frame.height - 2, 0.1],
        [frame.length * 0.95, 0.7],
      );
  }
}

/** Number of the wall of the bank with its portal */
const GATE_WALL = 2;

const lineOf = ([x, z, toX, toZ, base, eave]: MeasuredCityWall): LoungeWall => [x, z, toX, toZ, base, eave];

/** Measured houses of the old town at the square */
function drawOldTownHouses(site: LoungeSite, letters: BankLetters): void {
  const { batch, place, surroundings } = site;
  const { bank, seventies, bankGate, bankSign } = place.buildings;
  for (const house of surroundings.city.houses)
    if (house[0] === bank)
      house[6].forEach((wall, i) => {
        drawConcreteFront(site, lineOf(wall), {
          seed: 96 + i,
          gate: i === GATE_WALL ? bankGate : null,
          sign: () => letters.get(bankSign, true),
        });
      });
    else if (house[0] === seventies)
      for (const wall of house[6])
        if (!wall[8]) {
          const [x, z, toX, toZ] = wall;
          drawRibbonFront(batch, lineOf(wall), !!wall[7] && Math.hypot(x - toX, z - toZ) > 15 && x < -290);
        }
}

export function drawBuildings(site: LoungeSite, letters: BankLetters): void {
  drawTileHouses(site, letters);
  drawOldTownHouses(site, letters);
}
