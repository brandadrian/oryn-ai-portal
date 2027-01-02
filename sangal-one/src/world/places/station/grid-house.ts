import type { Material } from 'three';
import type { StationContent } from '../../../content/schemas/station';
import { colorNumber } from '../../building-kit/wall-frame';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { wallsOf, drawShell } from './survey-shell';
import { WallPlane, type StationWall } from './wall-plane';

type GridHouse = StationContent['gridHouses'][number];

/** What one grid house draws with */
interface GridLook {
  hasBands: boolean;
  axis: number;
  fascia: number;
  sign: Material;
  top: Material;
  shopWindow: Material;
}

/** Grid of one wall: axes, floors and the foot of the upper floors */
interface Grid {
  plane: WallPlane;
  wall: StationWall;
  axes: number;
  step: number;
  floors: number;
  floorHeight: number;
  bottom: number;
}

const FRAME = 0xe9e4d7;
const MIN_WALL_M = 2.5;
const FLOOR_M = 3.2;

function drawBandFloor({ plane, wall, axes, floorHeight, bottom }: Grid, [i, y]: [number, number]): void {
  plane.add('pane', [0, y + 0.15, 0.03], [wall.length - 0.3, floorHeight * 0.52, 1], 0xcfd8dd);
  for (let j = 0; j <= axes; j++)
    plane.add(
      'part',
      [(j / axes - 0.5) * (wall.length - 0.3), y + 0.15, 0.05],
      [0.16, floorHeight * 0.52, 0.14],
      0xe6e2d8,
    );
  plane.add('part', [0, bottom + i * floorHeight + 0.1, 0.45], [wall.length + 0.5, 0.22, 1], 0xb5ac9c);
}

function drawWindowFloor({ plane, wall, axes, step, floorHeight }: Grid, y: number): void {
  for (let j = 0; j < axes; j++) {
    const along = (j + 0.5) * step - wall.length / 2;
    const kind = plane.site.random() < 0.5 ? 'curtain' : 'pane';
    plane.add(kind, [along, y + 0.1, 0.03], [step - 0.5, floorHeight * 0.68, 1], 0xdfe6e9);
    plane.add('trim', [along + 0.18 * step, y + 0.1, 0.05], [0.06, floorHeight * 0.68, 0.05], 0x8b8d8a);
    plane.add(
      'part',
      [along, y - floorHeight * 0.38, 0.06],
      [step - 0.45, floorHeight * 0.2, 0.12],
      0xbdb6a5,
    );
  }
}

/** Piers and floor bands of the grid */
function drawFrame({ plane, wall, axes, step, floors, floorHeight, bottom }: Grid): void {
  for (let j = 0; j <= axes; j++)
    plane.add(
      'part',
      [
        Math.max(-wall.length / 2 + 0.12, Math.min(wall.length / 2 - 0.12, j * step - wall.length / 2)),
        (bottom + wall.eave) / 2,
        0.14,
      ],
      [0.34, wall.eave - bottom, 0.3],
      FRAME,
    );
  for (let i = 0; i <= floors; i++)
    plane.add('part', [0, bottom + i * floorHeight, 0.12], [wall.length, 0.24, 0.26], FRAME);
}

/** Shop windows, fascia, signs and awnings of the ground floor */
function drawShops({ plane, wall, axes, step }: Grid, look: GridLook): void {
  for (let j = 0; j < axes; j++) {
    const along = (j + 0.5) * step - wall.length / 2;
    plane.quad(
      look.shopWindow,
      [along - step * 0.46, along + step * 0.46],
      [wall.base + 0.3, wall.base + 3.1],
      0.05,
    );
    plane.add('part', [along - step / 2, wall.base + 1.6, 0.08], [0.14, 3.4, 0.16], 0x3a332e);
  }
  plane.add('part', [0, wall.base + 3.6, 0.3], [wall.length, 0.9, 0.7], look.fascia);
  if (!(wall.length > 9 && wall.flags & 1)) return;
  plane.quad(
    look.sign,
    [-wall.length * 0.38, wall.length * 0.38],
    [wall.base + 3.25, wall.base + 3.95],
    0.67,
  );
  plane.quad(look.top, [-wall.length * 0.3, wall.length * 0.3], [wall.eave - 2, wall.eave - 1], 0.34);
  if (look.hasBands) return;
  for (let awning = 0; awning < 3; awning++) {
    const along = (awning - 1) * wall.length * 0.28;
    plane.add('stBox', [along, wall.base + 2.5, 2.2], [2.6, 0.06, 2.6], 0xf3efe4);
    plane.add('stBox', [along, wall.base + 1.2, 2.2], [0.06, 2.5, 0.06], 0x8a8d8e);
  }
}

function drawGridWall(site: StationSite, wall: StationWall, look: GridLook): void {
  const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]);
  const isLow = wall.base < 1;
  const groundFloor = isLow ? 4.4 : 0.2;
  const axes = Math.max(1, Math.round(wall.length / look.axis));
  const floors = Math.max(1, Math.round((wall.eave - wall.base - groundFloor - 0.4) / FLOOR_M));
  const floorHeight = (wall.eave - wall.base - groundFloor - 0.4) / floors;
  const bottom = wall.base + groundFloor;
  const grid: Grid = { plane, wall, axes, step: wall.length / axes, floors, floorHeight, bottom };
  for (let i = 0; i < floors; i++) {
    const y = bottom + (i + 0.5) * floorHeight;
    if (look.hasBands) drawBandFloor(grid, [i, y]);
    else drawWindowFloor(grid, y);
  }
  if (!look.hasBands) drawFrame(grid);
  plane.add(
    'part',
    [0, wall.eave + 0.1, 0.8],
    [wall.length + 1.8, 0.26, 2.1],
    look.hasBands ? 0x6d665c : 0xe5dfd0,
  );
  if (isLow && wall.length > 3) drawShops(grid, look);
}

/** Post-war house with a grid of windows or bands of windows, a flat roof and a shop floor */
export function drawGridHouse(site: StationSite, { materials }: StationLook, house: GridHouse): void {
  const letters = materials.gridLetters.get(house.id);
  if (!letters) return;
  const wallMaterial = house.wall === 'plaster' ? materials.whitePlaster : materials.concrete;
  drawShell(site, house.id, { wall: wallMaterial, roof: materials.slate, flat: materials.flatGrey });
  const look: GridLook = {
    hasBands: house.hasBands ?? false,
    axis: house.axis,
    fascia: colorNumber(house.fascia),
    sign: letters.sign,
    top: letters.top,
    shopWindow: materials.shopWindows[3] ?? materials.plain,
  };
  for (const wall of wallsOf(site.tile, house.id))
    if (wall.length > MIN_WALL_M && wall.eave - wall.base > 4) drawGridWall(site, wall, look);
}
