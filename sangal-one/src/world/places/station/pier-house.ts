import type { Material } from 'three';
import type { StationContent } from '../../../content/schemas/station';
import { colorNumber } from '../../building-kit/wall-frame';
import { createSurface } from '../../rendering/materials';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane, type StationWall } from './wall-plane';

type PierHouse = StationContent['pierHouses'][number];

/** What one pier house draws with */
interface PierLook {
  pier: number;
  panel: number;
  hasAwnings: boolean;
  shopWindow: Material;
  awning: Material;
  sign: Material | undefined;
}

/** Layout of one wall: axes, floors and the foot of the upper floors */
interface Piers {
  plane: WallPlane;
  wall: StationWall;
  isLow: boolean;
  groundFloor: number;
  axes: number;
  step: number;
  floors: number;
  floorHeight: number;
  bottom: number;
  /** Height of the facade from the foot to the eave */
  height: number;
}

const PLASTER_GRAIN = 18;
const SHOP_WINDOW = 4;
const MULLION = 0x3c4144;

/** Piers through all upper floors, with their capitals */
function drawPiers({ plane, wall, axes, step, groundFloor, bottom, height }: Piers, pier: number): void {
  for (let j = 0; j <= axes; j++) {
    const along = Math.max(
      -wall.length / 2 + 0.3,
      Math.min(wall.length / 2 - 0.3, j * step - wall.length / 2),
    );
    plane.add(
      'part',
      [along, (bottom + wall.eave - 1) / 2, 0.3],
      [0.62, height - groundFloor - 1, 0.6],
      pier,
    );
    plane.add('part', [along, wall.eave - 1.35, 0.4], [0.8, 0.5, 0.75], pier);
  }
}

/** Shop window of one axis, with an awning at the street */
function drawShop(piers: Piers, [j, along]: [number, number], look: PierLook): void {
  const { plane, wall, groundFloor, step } = piers;
  plane.quad(
    look.shopWindow,
    [along - step / 2 + 0.35, along + step / 2 - 0.35],
    [wall.base + 0.35, wall.base + groundFloor - 1.1],
    0.06,
  );
  plane.add('part', [along, wall.base + groundFloor - 1.9, 0.1], [step - 0.7, 0.1, 0.1], MULLION);
  plane.add('part', [along, wall.base + (groundFloor - 1) / 2, 0.1], [0.1, groundFloor - 1.2, 0.1], MULLION);
  if (look.hasAwnings && wall.flags & 1 && j % 2 === 0)
    plane.site.quad(look.awning, [
      plane.at(along - step / 2 + 0.4, wall.base + 2.7, 1.6),
      plane.at(along + step / 2 - 0.4, wall.base + 2.7, 1.6),
      plane.at(along + step / 2 - 0.4, wall.base + 3.8, 0.2),
      plane.at(along - step / 2 + 0.4, wall.base + 3.8, 0.2),
    ]);
}

/** Pairs of windows between the piers, panels below them, a shop in the ground floor */
function drawAxes(piers: Piers, look: PierLook): void {
  const { plane, wall, axes, step, floors, floorHeight, bottom, groundFloor, height } = piers;
  for (let j = 0; j < axes; j++) {
    const along = (j + 0.5) * step - wall.length / 2;
    const width = (step - 1) / 2 - 0.1;
    for (let i = 0; i < floors; i++) {
      const y = bottom + (i + 0.5) * floorHeight;
      for (const side of [-1, 1])
        plane.window(
          {
            along: along + side * (width / 2 + 0.1),
            y: y + 0.15,
            width,
            height: floorHeight * (i === floors - 1 ? 0.5 : 0.62),
          },
          look.pier,
          { bars: 1, rows: 2, out: 0.05 },
        );
      plane.add(
        'part',
        [along, y - floorHeight * 0.42, 0.14],
        [step - 0.6, floorHeight * 0.14, 0.16],
        look.panel,
      );
    }
    plane.add(
      'part',
      [along, bottom + (height - groundFloor - 1) / 2, 0.16],
      [0.16, height - groundFloor - 1, 0.2],
      look.pier,
    );
    if (piers.isLow) drawShop(piers, [j, along], look);
  }
}

/** Piers of the ground floor, cornices, sign and dormers */
function drawTop({ plane, wall, isLow, axes, step, groundFloor, bottom }: Piers, look: PierLook): void {
  if (isLow)
    for (let j = 0; j <= axes; j++)
      plane.add(
        'part',
        [
          Math.max(-wall.length / 2 + 0.35, Math.min(wall.length / 2 - 0.35, j * step - wall.length / 2)),
          wall.base + groundFloor / 2,
          0.15,
        ],
        [0.7, groundFloor, 0.34],
        look.pier,
      );
  plane.add('part', [0, bottom - 0.3, 0.3], [wall.length + 0.1, 0.9, 0.5], look.pier);
  plane.add('part', [0, wall.eave - 0.75, 0.35], [wall.length + 0.3, 0.4, 0.8], look.pier);
  plane.add('part', [0, wall.eave - 0.15, 0.85], [wall.length + 1.2, 0.35, 1.7], look.pier);
  if (isLow && look.sign && wall.length > 12 && wall.flags & 1)
    plane.quad(look.sign, [-5, 5], [bottom - 0.7, bottom + 0.1], 0.57);
  if (wall.length > 6)
    for (let j = 0; j < axes; j++) {
      const along = (j + 0.5) * step - wall.length / 2;
      plane.add('part', [along, wall.eave + 1.5, -1.6], [1.5, 1.7, 2], 0x5c5751);
      plane.add('pane', [along, wall.eave + 1.55, -0.57], [1.1, 1.2, 1], 0xdde4e8);
      plane.add('part', [along, wall.eave + 2.4, -1.5], [1.8, 0.16, 2.3], 0x4b4742);
    }
}

function drawPierWall(site: StationSite, wall: StationWall, look: PierLook): void {
  const isLow = wall.base < 2.5;
  const groundFloor = isLow ? 5 : 0.2;
  const axes = Math.max(1, Math.round(wall.length / 3.5));
  const height = wall.eave - wall.base;
  const floors = Math.max(1, Math.round((height - groundFloor - 1) / 3.7));
  const piers: Piers = {
    plane: new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]),
    wall,
    isLow,
    groundFloor,
    axes,
    step: wall.length / axes,
    floors,
    floorHeight: (height - groundFloor - 1) / floors,
    bottom: wall.base + groundFloor,
    height,
  };
  drawPiers(piers, look.pier);
  drawAxes(piers, look);
  drawTop(piers, look);
}

/** Commercial house with piers through all floors, pairs of windows between them and a high shop floor */
export function drawPierHouse(site: StationSite, { materials }: StationLook, house: PierHouse): void {
  const wallMaterial = createSurface(materials.plasters.get(PLASTER_GRAIN), colorNumber(house.wall));
  drawShell(site, house.id, { wall: wallMaterial, roof: materials.greyRoof, flat: materials.flatGrey });
  const pier = colorNumber(house.pier);
  // As in the former script, picture 0 also means the usual picture
  const shopWindow = (house.shopWindow ?? 0) === 0 ? SHOP_WINDOW : (house.shopWindow ?? SHOP_WINDOW);
  const look: PierLook = {
    pier,
    panel: house.panel === undefined ? pier : colorNumber(house.panel),
    hasAwnings: house.hasAwnings ?? false,
    shopWindow: materials.shopWindows[shopWindow] ?? materials.plain,
    awning: materials.whitePlaster,
    sign: materials.pierSigns.get(house.id),
  };
  for (const wall of wallsOf(site.tile, house.id))
    if (wall.length > 2.4 && wall.eave - wall.base > 4) drawPierWall(site, wall, look);
}
