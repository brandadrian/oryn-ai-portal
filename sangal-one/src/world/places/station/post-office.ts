import type { Position } from '../../../shared/geometry';
import { dressWall, type DressLook } from './dress';
import { drawPortalDoor, drawWallLantern, type DoorPlace } from './portal-door';
import type { DrawStationPart, StationLook } from './station-look';
import type { StationSite } from './station-site';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane, type StationWall } from './wall-plane';

const STONE = 0xa5a298;
const PLINTH = 0x8f8c83;
const REVEAL = 0.24;
const LOOK: DressLook = {
  axis: 4.5,
  floor: 4.35,
  windowWidth: 0.85,
  group: 3,
  stone: STONE,
  plinth: PLINTH,
  reveal: REVEAL,
  hasRoughFoot: true,
};
/** The second arch from each end of the main front is an entrance */
const DOORS = [1, 5];
/** Main front to the station square, with the arcade */
const FRONT: StationWall = {
  x: -509.2,
  z: 183.7,
  toX: -546.9,
  toZ: 206,
  length: 43.8,
  base: -0.5,
  eave: 21,
  flags: 0,
  turn: Math.atan2(183.7 - 206, -546.9 + 509.2),
};
const TOWER_WALLS: [number, number, number, number][] = [
  [-550.6, 204.4, -557.4, 208.2],
  [-544.9, 212, -548.8, 205],
  [-557.6, 209.9, -554, 216.8],
  [-552.3, 217, -545.4, 213.3],
];
const TOWER_X = -551.6;
const TOWER_Z = 210.9;
const CHIMNEY_TURN = Math.atan2(262.2 - 255.3, 11.7);

/** A measured wall that is part of the main front, which is dressed as a whole */
const isOnFront = (wall: StationWall): boolean =>
  wall.base < 12 &&
  wall.eave > 20.5 &&
  wall.eave < 21.5 &&
  wall.z < 206.5 &&
  wall.toZ < 206.5 &&
  wall.toX > wall.x - 40 &&
  Math.abs((wall.x + 509.2) * 19 - (wall.z - 183.7) * -32.6) < 45;

/** Low wing with arched windows */
function drawLowWing(site: StationSite, wall: StationWall): void {
  const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ], undefined, REVEAL);
  const count = Math.max(1, Math.round(wall.length / 4));
  const step = wall.length / count;
  if (wall.length > 5)
    for (let j = 0; j < count; j++)
      plane.arch(
        { along: (j + 0.5) * step - wall.length / 2, y: 2.3, width: Math.min(2.7, step * 0.7), height: 4.1 },
        STONE,
        0.03,
      );
  plane.add('part', [0, wall.eave - 0.2, 0.25], [wall.length + 0.2, 0.5, 0.6], STONE);
}

/** Part of the main front, too small, the tower or too low */
const isSkipped = (wall: StationWall): boolean =>
  (isOnFront(wall) && wall.length > 5) || wall.length < 3.3 || wall.eave > 23.5 || wall.eave - wall.base < 3;

/** Main front with the arcade, two of its arches are entrances with a lantern on each side */
function drawFront(site: StationSite, look: StationLook, walls: StationWall[]): void {
  const draw = (plane: WallPlane, door: DoorPlace): void => {
    drawPortalDoor(plane, look, door);
    for (const side of [-1, 1]) drawWallLantern(plane, [door.along + side * 2.75, 2.9, door.out + 0.1]);
  };
  const dress = { ...LOOK, groundFloor: 6.2, arch: 3.7, axis: 6.2, archOut: 0.2, doors: { at: DOORS, draw } };
  dressWall(site, FRONT, dress, walls);
}

function drawWalls(site: StationSite, walls: StationWall[]): void {
  for (const wall of walls) {
    if (isSkipped(wall)) continue;
    if (wall.base < 1 && wall.eave > 18) dressWall(site, wall, { ...LOOK, groundFloor: 6.2, arch: 2.7 });
    else if (wall.base < 1 && wall.eave < 8) drawLowWing(site, wall);
    else if (wall.eave > 18 && wall.length > 6) dressWall(site, wall, LOOK);
  }
}

const distanceToTower = ([x, , z]: Position): number => Math.hypot(x + 551.6, z - 210.9);

/** Tower: four clock faces, slits, cornices, spire */
function drawTower(site: StationSite, look: StationLook): void {
  for (const [x, z, toX, toZ] of TOWER_WALLS) {
    let plane = new WallPlane(site, [x, z, toX, toZ]);
    if (distanceToTower(plane.at(0, 0, 1)) < distanceToTower(plane.at(0, 0, 0)))
      plane = new WallPlane(site, [toX, toZ, x, z]);
    plane.quad(look.materials.clockStone, [-2.75, 2.75], [39.9, 45.4], 0.2);
    plane.add('part', [0, 47.1, 0.3], [plane.length + 1, 0.5, 0.7], STONE);
    plane.add('part', [0, 35.3, 0.75], [plane.length + 0.6, 0.45, 1.1], STONE);
    plane.add('part', [0, 38.2, 0.18], [3.6, 0.8, 0.3], STONE);
    for (const along of [-0.7, 0, 0.7]) {
      plane.add('pane', [along, 31.5, 0.72], [0.36, 1.5, 1], 0x8d969c);
      plane.add('pane', [along, 25.5, 0.72], [0.36, 1.5, 1], 0x8d969c);
    }
    plane.add('part', [0, 46.3, 0.12], [plane.length, 0.9, 0.14], PLINTH);
    if (x === -550.6)
      for (const y of [9.6, 14, 18.2])
        for (const along of [-1.15, 0, 1.15])
          plane.window({ along, y, width: 0.85, height: 2.3 }, STONE, { bars: 1, rows: 3, out: 1.02 });
  }
  site.part('stCyl', [TOWER_X, 56, TOWER_Z], [0.12, 6, 0.12], 0, 0x4a5054);
  site.part('stBall', [TOWER_X, 53.6, TOWER_Z], [0.7, 0.7, 0.7], 0, 0x5f7f6e);
}

/** Dormers with a round roof on the long eaves */
function drawDormers(site: StationSite, walls: StationWall[]): void {
  for (const wall of walls)
    if (wall.base < 1 && wall.eave > 18 && wall.eave < 22 && wall.length > 16) {
      const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]);
      const count = Math.round(wall.length / 4.6);
      for (let i = 0; i < count; i++) {
        const along = ((i + 0.5) * wall.length) / count - wall.length / 2;
        plane.add('stDorm', [along, wall.eave + 1.2, -3.4], [1, 1, 1], 0x57534d);
        plane.add('arch', [along, wall.eave + 2, -0.98], [1.15, 0.78, 1], 0xcfd8dc);
        site.later(() => {
          for (const side of [-0.2, 0.2])
            plane.add('trim', [along + side, wall.eave + 1.95, -0.95], [0.06, 1.3, 0.05], 0xf0ede4);
        });
      }
    }
}

/** Main post office with its clock tower */
export const drawPostOffice: DrawStationPart = (site, look) => {
  const id = look.place.buildings.postOffice;
  const { postStone, patina, flatGrey, postRoof } = look.materials;
  drawShell(site, id, {
    wall: postStone,
    roof: (corners, isLevel) =>
      corners.every((corner) => corner[1] > 40) ? patina : isLevel ? flatGrey : postRoof,
    flat: flatGrey,
  });
  const walls = wallsOf(site.tile, id);
  drawFront(site, look, walls);
  drawWalls(site, walls);
  drawTower(site, look);
  drawDormers(site, walls);
  // Chimney of brick
  site.part('stBox', [-533, 27.5, 236], [2.2, 8, 1.5], CHIMNEY_TURN, 0x8f4a35);
  site.part('stBox', [-533, 31.6, 236], [2.5, 0.5, 1.8], CHIMNEY_TURN, 0xb5a890);
  const main = walls.find((wall) => wall.length > 30 && wall.base < 1 && wall.eave > 18);
  if (main)
    new WallPlane(site, [main.x, main.z, main.toX, main.toZ]).quad(
      look.materials.postLetters,
      [-6, 6],
      [6.35, 7.35],
      0.2,
    );
};
