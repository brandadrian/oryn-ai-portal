import type { Position } from '../../../shared/geometry';
import { drawRaisedLetters } from './raised-letters';
import type { DrawStationPart, StationLook } from './station-look';
import type { StationSite } from './station-site';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane, type StationWall } from './wall-plane';

const TOWER_FROM_M = 20;
/** Grid of the picture of the tower: panes across, width and height of a pane, height of the lowest edge */
const GRID = { panes: 13, width: 1.34, height: 3.2875, rows: 16, foot: -1.4, band: 0.94 };
const FRAME = 0x171c22;
const MULLION = 0x8795a3;
const ON_WALL_M = 0.3;
/** Heights of the floors in the picture of the podium */
const PODIUM_FLOORS = [6.45, 9.47];
const FIN_M = 1.5;
const ENTRANCE = { width: 8.4, leaves: 6, height: 3.2, canopy: 3.3, reach: 2.6 };
/** The doors start this far above the foot of the wall */
const STEP_M = 0.25;
const ALUMINIUM = 0xaab2b6;
const WARM_GLASS = 0xf1e6c8;

const planeOf = (site: StationSite, wall: StationWall): WallPlane =>
  new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]);
const isTowerWall = (wall: StationWall): boolean => wall.eave > 40 && wall.length > 5;
/** Panes side by side on a wall, so that the last one ends at the corner */
const panesOn = (wall: StationWall): number => Math.max(1, Math.round(wall.length / GRID.width));

/** Distance of a corner from the start of the wall that it stands on, with the panes of that wall */
function shareOnWall(walls: readonly StationWall[], corners: readonly Position[], at: Position): number {
  const along = (wall: StationWall, [x, , z]: Position): number =>
    ((x - wall.x) * (wall.toX - wall.x) + (z - wall.z) * (wall.toZ - wall.z)) / wall.length;
  const beside = (wall: StationWall, [x, , z]: Position): number =>
    Math.abs((x - wall.x) * (wall.toZ - wall.z) - (z - wall.z) * (wall.toX - wall.x)) / wall.length;
  const isOn = (wall: StationWall): boolean =>
    corners.every((corner) => {
      const distance = along(wall, corner);
      return beside(wall, corner) < ON_WALL_M && distance > -ON_WALL_M && distance < wall.length + ON_WALL_M;
    });
  const wall = walls.find(isOn);
  return wall ? (along(wall, at) / wall.length) * (panesOn(wall) / GRID.panes) : (at[0] + at[2]) / 17.4;
}

/** Tower of glass: dark band at the eave; close by a mullion on every joint and a band at every floor */
function drawTowerWall(site: StationSite, wall: StationWall): void {
  const plane = planeOf(site, wall);
  plane.add('part', [0, wall.eave - 0.15, 0.08], [wall.length, 0.7, 0.2], 0x1d2227);
  const foot = Math.max(wall.base, 11.5);
  site.later(() => {
    const count = panesOn(wall);
    const [middle, height] = [(foot + wall.eave) / 2, wall.eave - foot];
    for (let i = 0; i <= count; i++) {
      const along = (i / count - 0.5) * wall.length;
      plane.add('trim', [along, middle, 0.06], [0.12, height, 0.16], FRAME);
      plane.add('trim', [along, middle, 0.16], [0.05, height, 0.08], MULLION);
    }
    for (let row = 1; row <= GRID.rows; row++) {
      const y = GRID.foot + row * GRID.height - 0.1;
      if (y < foot || y > wall.eave) continue;
      plane.add('trim', [0, y, 0.05], [wall.length, 0.24, 0.12], FRAME);
      plane.add('trim', [0, y - GRID.band * 2.35, 0.04], [wall.length, 0.07, 0.08], FRAME);
    }
  });
}

/** Ledges on every floor of the podium and slim fins of metal between them */
function drawPodiumFloors(plane: WallPlane, wall: StationWall): void {
  for (const y of PODIUM_FLOORS) plane.add('part', [0, y, 0.25], [wall.length + 0.5, 0.34, 0.7], 0x25292c);
  plane.site.later(() => {
    const count = Math.round(wall.length / FIN_M);
    for (let i = 0; i <= count; i++)
      plane.add(
        'trim',
        [(i / count - 0.5) * wall.length, (wall.eave + 4) / 2, 0.14],
        [0.07, wall.eave - 4, 0.28],
        0x3a4247,
      );
    for (const y of PODIUM_FLOORS)
      plane.add('trim', [0, y + 0.95, 0.56], [wall.length + 0.5, 0.05, 0.05], 0x6d767c);
  });
}

/** Shop windows of the ground floor in frames of metal, with a low wall below the glass */
function drawShopWindows(plane: WallPlane, wall: StationWall): void {
  const count = Math.round(wall.length / 3.4);
  const step = wall.length / count;
  for (let i = 0; i < count; i++) {
    const along = (i + 0.5) * step - wall.length / 2;
    plane.add('pane', [along, 1.7, 0.05], [step * 0.94, 3.4, 1], 0xe6eef0);
    plane.add('part', [along - step / 2, 1.6, 0.16], [0.2, 3.9, 0.36], 0x22272a);
  }
  plane.site.later(() => {
    plane.add('trim', [0, -0.3, 0.14], [wall.length, 1.3, 0.2], 0x2a2f33);
    plane.add('trim', [0, 2.75, 0.1], [wall.length, 0.09, 0.14], 0x596268);
    for (let i = 0; i < count; i++)
      plane.add('trim', [(i + 0.5) * step - wall.length / 2, 1.7, 0.09], [0.07, 3.2, 0.12], 0x596268);
  });
}

/** Dark podium with shop windows */
function drawPodium(plane: WallPlane, wall: StationWall): void {
  plane.add('part', [0, wall.eave - 0.3, 0.2], [wall.length + 0.2, 0.8, 0.5], 0x2a2f33);
  drawShopWindows(plane, wall);
  drawPodiumFloors(plane, wall);
  plane.add('part', [0, 3.8, 0.3], [wall.length, 0.5, 0.7], 0x3a4044);
}

/** Glass doors in frames of aluminium below a canopy, with the name of the house on its edge */
function drawEntrance(plane: WallPlane, { place }: StationLook, base: number): void {
  const { width, leaves, height, canopy, reach } = ENTRANCE;
  const leaf = width / leaves;
  const out = 0.5;
  const floor = base + STEP_M;
  const middle = floor + height / 2;
  plane.add('part', [0, middle, out / 2 - 0.05], [width + 0.5, height + 0.4, out], 0x1b1f22);
  plane.add('stBox', [0, canopy, reach / 2], [width + 1.6, 0.4, reach], 0x2f3538);
  plane.add('stBox', [0, canopy - 0.22, reach / 2], [width + 1.2, 0.05, reach - 0.4], 0xfff3d6);
  for (const side of [-1, 1])
    plane.add(
      'stBox',
      [side * (width / 2 + 0.5), canopy / 2 - 0.3, reach - 0.3],
      [0.16, canopy + 0.6, 0.16],
      ALUMINIUM,
    );
  const { site } = plane;
  const [x, , z] = plane.at(0, 0, out / 2);
  site.addSolid(x, z, plane.turn, [width + 0.5, out]);
  for (const side of [-1, 1]) {
    const [postX, , postZ] = plane.at(side * (width / 2 + 0.5), 0, reach - 0.3);
    site.addObstacle(postX, postZ, 0.15);
  }
  for (let i = 0; i < leaves; i++)
    plane.add('pane', [(i + 0.5) * leaf - width / 2, middle, out + 0.01], [leaf, height, 1], WARM_GLASS);
  drawRaisedLetters(plane, place.labels.townHall, [0, canopy, reach + 0.04], {
    height: 0.3,
    color: 0xe8ecee,
  });
  plane.site.later(() => {
    for (let i = 0; i <= leaves; i++)
      plane.add('trim', [i * leaf - width / 2, middle, out + 0.04], [0.09, height, 0.1], ALUMINIUM);
    for (const y of [0.05, 2.2, height])
      plane.add('trim', [0, floor + y, out + 0.04], [width, 0.09, 0.1], ALUMINIUM);
    for (let i = 1; i < leaves; i += 2)
      for (const side of [-0.16, 0.16])
        plane.add(
          'stCyl',
          [i * leaf - width / 2 + side, floor + 1.1, out + 0.14],
          [0.045, 0.9, 0.045],
          0xdfe3e5,
        );
  });
}

/** The long side of the podium looks to the bus stops, there is the entrance */
const longestPodiumWall = (walls: readonly StationWall[]): StationWall | undefined =>
  walls.filter(isPodiumWall).sort((one, other) => other.length - one.length)[0];
const isPodiumWall = (wall: StationWall): boolean =>
  wall.eave > 11 && wall.eave < 17 && wall.base < 1 && wall.length > 6;

/** Town hall: tower of glass above a dark podium */
export const drawTownHall: DrawStationPart = (site, look) => {
  const id = look.place.buildings.townHall;
  const { towerGlass, darkPodium, flatGrey } = look.materials;
  const walls = wallsOf(site.tile, id);
  const towerWalls = walls.filter(isTowerWall);
  const isTower = (corners: readonly Position[]): boolean => corners.some(([, y]) => y > TOWER_FROM_M);
  drawShell(site, id, {
    wall: (corners) => (isTower(corners) ? towerGlass : darkPodium),
    roof: flatGrey,
    flat: flatGrey,
    wallPicture: (along, y, corners, corner) =>
      isTower(corners)
        ? [shareOnWall(towerWalls, corners, corner), (y - GRID.foot) / (GRID.rows * GRID.height)]
        : [along / 6, y / 12.5],
  });
  for (const wall of towerWalls) drawTowerWall(site, wall);
  for (const wall of walls.filter(isPodiumWall)) drawPodium(planeOf(site, wall), wall);
  const front = longestPodiumWall(walls);
  if (front) drawEntrance(planeOf(site, front), look, front.base);
  site.part('stCyl', [-476.7, 55, 55], [0.12, 7.4, 0.12], 0, 0x555b5e);
  site.part('stBox', [-476.7, 52.2, 55], [3, 1.6, 2.4], site.grid.turn, 0x4a5054);
};
