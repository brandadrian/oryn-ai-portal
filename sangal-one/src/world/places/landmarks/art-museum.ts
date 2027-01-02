import { PlaceWall } from '../place-kit/place-wall';
import { Facade } from './facade';
import { facadesOf, type Site } from './site';
import { drawClassicWindow, drawNiche } from './windows';

const CREAM = 0xf3f0e7;
const BASE = 0xd2cec3;
const PLINTH_Y = -1.2;
const WOOD = 0xb07a48;
const DARK_WOOD = 0x8a5f3c;

function drawSkinAndCornices(facade: Facade, site: Site, isCentre: boolean): void {
  const { length, base, eave } = facade;
  const { rustication, plaster } = site.materials;
  facade.skin([base, PLINTH_Y], { material: rustication, color: BASE, out: 0.14, across: 2.6, up: 1.3 });
  facade.skin([PLINTH_Y, eave], { material: plaster, color: isCentre ? 0xdcd9cf : 0xe9e6dd, out: 0.05 });
  for (const [y, height, depth] of [
    [base + 0.35, 0.7, 0.4],
    [PLINTH_Y, 0.45, 0.45],
    [PLINTH_Y + 0.75, 0.2, 0.25],
    [4.35, 0.3, 0.3],
    [5.35, 0.5, 0.75],
  ] as const)
    if (y < eave) facade.cornice(y, height, depth, CREAM);
  if (length > 3)
    facade.row(0.7, (middle) => {
      facade.put('part', [middle, 5.05, 0.2], [0.22, 0.2, 0.55], CREAM);
    });
}

function drawEntranceWindows(facade: Facade): void {
  const { base, wall } = facade;
  const isEntrance = wall.centre.x < 330;
  const front = facade.shifted(0.14);
  for (const middle of [-4.8, -1.6, 1.6, 4.8]) {
    if (isEntrance && Math.abs(middle) < 2) {
      front.put('tor', [middle, base + 2.1, 0.1], [1.7, 2, 1], 0xd8b48a);
      front.put('rund', [middle, base + 2.1, 0], [1.7, 2, 1.4], CREAM);
    } else
      drawClassicWindow(front, [middle, base + 2.5], [1.5, 3], { color: CREAM, style: 'bogen', wood: WOOD });
  }
  for (let middle = -4.5; middle <= 4.6; middle += 3)
    for (const off of [-0.55, 0.55])
      drawClassicWindow(facade, [middle + off, 1.9], [0.85, 3.4], { color: CREAM, wood: WOOD });
  for (let middle = -6; middle <= 6.1; middle += 3)
    facade.put('part', [middle, 2, 0.18], [0.5, 4.5, 0.35], CREAM);
  if (isEntrance)
    for (let i = 0; i < 4; i++)
      facade.put(
        'part',
        [0, base + 0.12 + i * 0.16, 2 - i * 0.4],
        [8.5 - i * 0.5, 0.24, 2.6 - i * 0.4],
        0xcac6bb,
      );
}

/** Triangular pediment with acroterion, and the name below it */
function drawPediment(facade: Facade, site: Site): void {
  const { length, base } = facade;
  const rise = 2.3;
  site.materials.names.draw(site.faces, 'museum', [
    facade.at(-2.6, 4.55 - base, 0.4),
    facade.at(2.6, 4.55 - base, 0.4),
    facade.at(2.6, 5.2 - base, 0.4),
    facade.at(-2.6, 5.2 - base, 0.4),
  ]);
  site.faces.triangle(
    site.materials.plaster,
    0xe4e0d5,
    [
      facade.at(-length / 2, 5.6 - base, 0.35),
      facade.at(length / 2, 5.6 - base, 0.35),
      facade.at(0, 5.6 + rise - base, 0.35),
    ],
    [
      [0, 0],
      [3, 0],
      [1.5, 1],
    ],
  );
  for (const side of [-1, 1])
    facade.put(
      'part',
      [(side * length) / 4, 5.7 + rise / 2, 0.3],
      [Math.hypot(length / 2, rise) + 0.4, 0.35, 0.9],
      CREAM,
      -side * Math.atan2(rise, length / 2),
    );
  facade.put('kugel', [0, 6.3, 0.4], [2.2, 0.8, 0.3], BASE);
  facade.put('kugel', [0, 5.7 + rise + 0.5, 0.3], [0.6, 1, 0.5], 0x9a8f78);
}

function drawSideWindows(facade: Facade): void {
  const { length, base, wall } = facade;
  const front = facade.shifted(0.14);
  const { x } = wall.centre;
  if (length < 7.5 && Math.abs(x - 345) > 25 && (x < 330 || x > 364) && length > 5.5) {
    drawNiche(facade, [0, 1.9], CREAM);
    drawClassicWindow(front, [0, base + 2.5], [1.2, 2.6], { color: CREAM, style: 'bogen', wood: WOOD });
    return;
  }
  facade.row(
    3.1,
    (middle) => {
      const style = length > 11 ? 'giebel' : 'sims';
      drawClassicWindow(facade, [middle, 1.9], [1.35, 2.9], { color: CREAM, style, wood: DARK_WOOD });
      drawClassicWindow(front, [middle, base + 2.5], [1.3, 2.5], {
        color: CREAM,
        style: 'bogen',
        wood: DARK_WOOD,
      });
    },
    1,
  );
}

function drawWall(measured: Facade, site: Site): void {
  const isCentre = measured.length > 13 && measured.wall.ridge > 6.5;
  const facade = isCentre ? measured.shifted(0.35) : measured;
  const { length } = facade;
  if (length < 0.6) return;
  drawSkinAndCornices(facade, site, isCentre);
  if (length < 2.4) return;
  for (const side of [-1, 1]) {
    facade.put('part', [side * (length / 2 - 0.4), 2, 0.12], [0.7, 5, 0.3], CREAM);
    facade.put('part', [side * (length / 2 - 0.4), 4.1, 0.14], [0.85, 0.35, 0.4], CREAM);
  }
  if (!isCentre) drawSideWindows(facade);
  else {
    drawEntranceWindows(facade);
    drawPediment(facade, site);
  }
}

/** Middle of the park side: the survey left it open. Above it stands a gable of glass. */
const PARK_SIDE = new PlaceWall({
  from: { x: 344.1, z: -353.6 },
  to: { x: 361.1, z: -367.3 },
  base: -6.8,
  eave: 5.5,
});
const GLASS_GABLE_M = 1.9;

function drawParkSide(site: Site): void {
  const facade = new Facade(PARK_SIDE, site);
  drawWall(facade, site);
  const { length, eave, base } = facade;
  const foot = eave - base;
  site.faces.triangle(
    site.materials.glass,
    0xffffff,
    [
      facade.at(-length / 2, foot, 0.1),
      facade.at(length / 2, foot, 0.1),
      facade.at(0, foot + GLASS_GABLE_M, 0.1),
    ],
    [
      [0, 0],
      [8, 0],
      [4, 1],
    ],
  );
}

/** Art museum of 1877: neo-renaissance with rusticated base, pilasters, statues and pediment */
export function drawArtMuseum(site: Site): void {
  for (const facade of facadesOf(site, '125066644')) drawWall(facade, site);
  drawParkSide(site);
}
