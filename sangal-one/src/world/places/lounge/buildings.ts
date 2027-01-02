import type { Material } from 'three';
import { drawConcreteGrid, drawMetalGrid } from './bank-fronts';
import { drawClinkerFront, drawRibbonFront, drawTowerFront } from './house-fronts';
import type { BankLetters } from './markings';
import type { MeasuredCityWall } from '../measured-walls';
import type { LoungeSite } from './site';
import { EdgeFrame, drawShell, type LoungeWall } from './wall-edge';

const HIDDEN_WALL = 2;
const isOpen = (wall: LoungeWall) => !((wall[7] ?? 0) & HIDDEN_WALL);

/** Entrance of the bank with its upright name */
function drawBankEntrance(site: LoungeSite, wall: LoungeWall, sign: Material): void {
  const frame = new EdgeFrame(site.batch, wall);
  frame.part('part', [8.4, 1.6, 0.1], [4.4, 3, 0.08], 0x5d4a46);
  frame.part('pane', [8.4, 1.5, 0.2], [3.8, 2.7, 1], 0xe4eaec);
  for (let bar = -1; bar < 2; bar++)
    frame.part('trim', [8.4 + bar * 1.2, 1.5, 0.22], [0.07, 2.7, 0.06], 0xa9adae);
  frame.part('part', [8.4, 3.3, 1], [5.2, 0.14, 2], 0x6d7474);
  frame.board(sign, [0.8, 15, 0.12], [0.95, 6.4]);
}

/** Grey metal dress with the entrance of the bank and windows on the low walls */
function drawMetalHouse(site: LoungeSite, letters: BankLetters): void {
  const { batch, tile, surfaces, place } = site;
  const { buildings } = place;
  for (const [i, wall] of drawShell(batch, tile, buildings.metal, [
    surfaces.slats,
    surfaces.flatRoof,
  ]).entries())
    if (isOpen(wall)) {
      drawMetalGrid(batch, wall, 765 + i);
      if (Math.hypot((wall[0] ?? 0) + 271.7, (wall[1] ?? 0) - 312.8) < 1)
        drawBankEntrance(site, wall, letters.get(buildings.bankSign, true));
    } else if ((wall[5] ?? 0) - (wall[4] ?? 0) < 4) {
      const frame = new EdgeFrame(batch, wall);
      const count = Math.max(1, Math.round(frame.length / 2.85));
      for (let j = 0; j < count; j++)
        frame.part('pane', [((j + 0.5) * frame.length) / count, 1.75, 0.04], [1.7, 1.3, 1], 0xdfe8ea);
    }
}

/** Grey metal dress, clinker and the high building of the bank */
function drawTileHouses(site: LoungeSite, letters: BankLetters): void {
  const { batch, tile, surfaces, place } = site;
  const { buildings } = place;
  drawMetalHouse(site, letters);
  for (const [i, wall] of drawShell(batch, tile, buildings.clinker, [
    surfaces.clinker,
    surfaces.flatRoof,
  ]).entries())
    if (isOpen(wall)) {
      drawClinkerFront(batch, wall);
      if (i === 1)
        new EdgeFrame(batch, wall).board(letters.get(buildings.bankSign), [4.2, 3.3, 0.12], [3.2, 0.4]);
    }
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

const lineOf = ([x, z, toX, toZ, base, eave]: MeasuredCityWall): LoungeWall => [x, z, toX, toZ, base, eave];

/** Measured houses of the old town at the square */
function drawOldTownHouses(site: LoungeSite, letters: BankLetters): void {
  const { batch, place, surroundings } = site;
  const { bank, seventies, bankGate, bankSign } = place.buildings;
  for (const house of surroundings.city.houses)
    if (house[0] === bank)
      house[6].forEach((wall, i) => {
        drawConcreteGrid(batch, [lineOf(wall), 96 + i], i === 2 ? bankGate : null, () =>
          letters.get(bankSign, true),
        );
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
