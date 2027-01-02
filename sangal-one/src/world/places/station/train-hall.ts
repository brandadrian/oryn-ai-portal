import type { Position } from '../../../shared/geometry';
import type { StationLook } from './station-look';
import { platformTop } from './platform-slab-view';
import type { StationSite } from './station-site';
import { drawSteelColumn } from './steel-column';

/** Great hall from platform 1 to 4/5: green arched iron binders, a wooden ceiling, glass in the ridge */
const NEAR = 30;
const FAR = 55.3;
const FROM = -124;
const TO = -3;
/** Room of the hall, and how high signs reach that hang from its ceiling */
export const HALL = { from: FROM, to: TO, near: NEAR, far: FAR, ceiling: 11.9 };
const PIECES = 12;
const IRON = 0x6d7560;
const BAY_M = 11;
const COLUMN = { top: 5.6, width: 0.34 };

/** Across the tracks and height of the arch at piece k */
function arc(piece: number): [number, number] {
  const angle = (Math.PI * piece) / PIECES;
  return [
    (NEAR + FAR) / 2 - ((FAR - NEAR) / 2) * Math.cos(angle),
    5.5 + 6.9 * Math.pow(Math.sin(angle), 0.8),
  ];
}

/** Point on the arch of the binder at along */
function onArch(site: StationSite, along: number, piece: number, up = 0): Position {
  const [across, y] = arc(piece);
  const [x, z] = site.grid.spot(along, across);
  return [x, 0.05 + y + up, z];
}

/** Glass stands above the ridge as a lantern, with slats below it on both sides */
const LANTERN = { from: 5, to: 7, up: 0.75, ridge: 0.5 };

function drawLantern(site: StationSite, look: StationLook, [start, end]: [number, number]): void {
  const { skylight } = look.materials;
  const { from, to, up, ridge } = LANTERN;
  const top = (along: number): Position => onArch(site, along, 6, up + ridge);
  for (const piece of [from, to]) {
    const eaves = (along: number): Position => onArch(site, along, piece, up);
    site.quad(skylight, [eaves(start), eaves(end), top(end), top(start)], 9, 2);
    for (const height of [0.12, 0.42, up])
      site.rod(onArch(site, start, piece, height), onArch(site, end, piece, height), 0.16, IRON);
  }
  // The gables at the open ends of the hall
  for (const along of [start, end])
    if (along === FROM || along === TO) {
      const [left, right] = [from, to].map((piece) => onArch(site, along, piece, up)) as [Position, Position];
      site.triangle(skylight, [left, right, top(along)], [0, 0, 1, 0, 0.5, 1]);
    }
  site.later(() => {
    site.rod(top(start), top(end), 0.14, IRON);
    for (let along = start; along < end; along += BAY_M / 4)
      for (const piece of [from, to]) {
        site.rod(onArch(site, along, piece, 0), onArch(site, along, piece, up), 0.08, IRON);
        site.rod(onArch(site, along, piece, up), top(along), 0.06, IRON);
      }
  });
}

function drawCeiling(site: StationSite, look: StationLook, [start, end]: [number, number]): void {
  for (let piece = 0; piece < PIECES; piece++) {
    if (piece >= LANTERN.from && piece < LANTERN.to) continue;
    for (const [material, up, across, boards] of [
      [look.materials.hallRoof, 0, 6, 1],
      [look.materials.roofBoards, -0.1, 5, 2],
    ] as const)
      site.quad(
        material,
        [
          onArch(site, start, piece, up),
          onArch(site, end, piece, up),
          onArch(site, end, piece + 1, up),
          onArch(site, start, piece + 1, up),
        ],
        across,
        boards,
      );
  }
  drawLantern(site, look, [start, end]);
  site.later(() => {
    for (let piece = 1; piece < PIECES; piece++)
      if (piece !== 6)
        site.rod(onArch(site, start, piece, -0.18), onArch(site, end, piece, -0.18), 0.1, IRON);
  });
}

function drawBinder(site: StationSite, along: number): void {
  for (let piece = 0; piece < PIECES; piece++) {
    site.rod(onArch(site, along, piece, -0.25), onArch(site, along, piece + 1, -0.25), 0.28, IRON);
    site.later(
      () => {
        site.rod(onArch(site, along, piece, -0.75), onArch(site, along, piece + 1, -0.75), 0.1, IRON);
      },
      () => {
        // Diagonals of the lattice, they meet in the middle of the piece
        const [foot, head] = piece < PIECES / 2 ? [-0.75, -0.25] : [-0.25, -0.75];
        site.rod(onArch(site, along, piece, foot), onArch(site, along, piece + 1, head), 0.06, IRON);
      },
      () => {
        const height = (onArch(site, along, piece, -0.25)[1] + onArch(site, along, piece + 1, -0.25)[1]) / 2;
        const [across] = arc(piece);
        const [next] = arc(piece + 1);
        site.rod(
          site.grid.position(along, (across + next) / 2, height + 0.05),
          site.grid.position(along, (across + next) / 2, height - 0.5 + 0.05),
          0.06,
          IRON,
        );
      },
    );
  }
  site.rod(
    site.grid.position(along, NEAR + 2.2, 8.1 + 0.05),
    site.grid.position(along, FAR - 2.2, 8.1 + 0.05),
    0.09,
    IRON,
  );
  for (const piece of [4, 8]) {
    const [across, y] = arc(piece);
    site.rod(
      site.grid.position(along, across, y - 0.3 + 0.05),
      site.grid.position(along, across, 8.1 + 0.05),
      0.06,
      IRON,
    );
  }
}

function drawColumns(site: StationSite, look: StationLook, along: number): void {
  for (const [across, side] of [
    [NEAR, 1],
    [FAR, -1],
  ] as const) {
    const floor = platformTop(site, look, [along, across]);
    drawSteelColumn(site, { along, across, floor, ...COLUMN, color: IRON });
    const foot = (): Position => site.grid.position(along, across, 3.9 + 0.05);
    site.rod(foot(), site.grid.position(along, across + side * 1.5, 6.9 + 0.05), 0.14, IRON);
    site.rod(foot(), site.grid.position(along, across - side * 1.6, 5.2 + 0.05), 0.12, IRON);
    for (const step of [-1, 1])
      site.rod(
        site.grid.position(along, across, 4.2 + 0.05),
        site.grid.position(along + step * 1.5, across, 5.5 + 0.05),
        0.1,
        IRON,
      );
  }
}

/** Letters at the open ends of the hall, seen mirrored from inside */
function drawHallEnds(site: StationSite, look: StationLook): void {
  for (const [along, side] of [
    [FROM, -1],
    [TO, 1],
  ] as const) {
    const [x, z] = site.grid.spot(along, 43);
    if (!site.isMine(x, z)) continue;
    const at = (across: number, y: number): Position =>
      site.grid.position(along + side * 0.25, across, y + 0.05);
    site.quad(look.materials.hallLetters, [
      at(42.6 - side * -5.5, 8.3),
      at(42.6 + side * -5.5, 8.3),
      at(42.6 + side * -5.5, 9.7),
      at(42.6 - side * -5.5, 9.7),
    ]);
    site.rod(
      site.grid.position(along, NEAR + 1, 8.2 + 0.05),
      site.grid.position(along, FAR - 1, 8.2 + 0.05),
      0.16,
      IRON,
    );
  }
}

export function drawTrainHall(site: StationSite, look: StationLook): void {
  for (let along = FROM; along <= TO + 0.1; along += BAY_M) {
    const end = Math.min(along + BAY_M, TO);
    const [x, z] = site.grid.spot(Math.min(along + 5.5, TO), 43);
    if (site.isMine(x, z) && end > along) drawCeiling(site, look, [along, end]);
    drawBinder(site, along);
    drawColumns(site, look, along);
  }
  for (const across of [NEAR, FAR])
    for (let along = FROM; along < TO; along += BAY_M)
      site.rod(
        site.grid.position(along, across, 5.5 + 0.05),
        site.grid.position(Math.min(along + BAY_M, TO), across, 5.5 + 0.05),
        0.24,
        IRON,
      );
  drawHallEnds(site, look);
}
