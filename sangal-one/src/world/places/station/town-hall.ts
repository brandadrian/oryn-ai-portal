import type { DrawStationPart } from './station-look';
import type { StationSite } from './station-site';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane, type StationWall } from './wall-plane';

const TOWER_FROM_M = 20;

/** Tower of glass: dark band at the eave, slim mullions close by */
function drawTowerWall(site: StationSite, plane: WallPlane, wall: StationWall): void {
  plane.add('part', [0, wall.eave - 0.15, 0.08], [wall.length, 0.7, 0.2], 0x1d2227);
  site.later(() => {
    const count = Math.round(wall.length / 1.34);
    for (let i = 0; i <= count; i++)
      plane.add('trim', [(i / count - 0.5) * wall.length, 30.6, 0.06], [0.1, 36.4, 0.22], 0x7d8894);
  });
}

/** Dark podium with shop windows */
function drawPodium(plane: WallPlane, wall: StationWall): void {
  plane.add('part', [0, wall.eave - 0.3, 0.2], [wall.length + 0.2, 0.8, 0.5], 0x2a2f33);
  const count = Math.round(wall.length / 3.4);
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) * wall.length) / count - wall.length / 2;
    plane.add('pane', [along, 1.7, 0.05], [(wall.length / count) * 0.9, 3.4, 1], 0xe6eef0);
    plane.add('part', [along - wall.length / count / 2, 1.7, 0.08], [0.16, 3.6, 0.16], 0x22272a);
  }
  plane.add('part', [0, 3.8, 0.3], [wall.length, 0.5, 0.7], 0x3a4044);
}

/** Town hall: tower of glass above a dark podium */
export const drawTownHall: DrawStationPart = (site, look) => {
  const id = look.place.buildings.townHall;
  const { towerGlass, darkPodium, flatGrey } = look.materials;
  const isTower = (corners: readonly (readonly number[])[]): boolean =>
    corners.some((corner) => (corner[1] ?? 0) > TOWER_FROM_M);
  drawShell(site, id, {
    wall: (corners) => (isTower(corners) ? towerGlass : darkPodium),
    roof: flatGrey,
    flat: flatGrey,
    wallPicture: (along, y, corners) =>
      isTower(corners) ? [along / 17.4, (y + 1.4) / 52.6] : [along / 6, y / 12.5],
  });
  for (const wall of wallsOf(site.tile, id)) {
    const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]);
    if (wall.eave > 40 && wall.base < 20 && wall.length > 5) drawTowerWall(site, plane, wall);
    if (wall.eave > 11 && wall.eave < 17 && wall.base < 1 && wall.length > 6) drawPodium(plane, wall);
  }
  site.part('stCyl', [-476.7, 55, 55], [0.12, 7.4, 0.12], 0, 0x555b5e);
  site.part('stBox', [-476.7, 52.2, 55], [3, 1.6, 2.4], site.grid.turn, 0x4a5054);
};
