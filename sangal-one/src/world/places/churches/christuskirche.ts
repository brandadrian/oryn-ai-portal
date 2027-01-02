import type { Material } from 'three';
import type { ChooseRoof } from '../place-kit/measured-walls';
import { PlaceWall } from '../place-kit/place-wall';
import { ChurchWall, type ChurchSite } from './church-wall';

const WHITE_STONE = 0xeeeadf;
const FIRST_FLOOR_M = 58.6;
const SECOND_FLOOR_M = 62.6;
const DARK = 0x3b3836;
const TOWER_M = 72;

/** Christuskirche (1895): brick villa with two towers, white cornices, gables and round-arched windows */
export const chooseChristusRoof =
  ({ materials }: ChurchSite): ChooseRoof =>
  (normal) =>
    normal[1] < 0.99 ? [materials.slate, 0x777c80] : null;

/** The wall between the middle part and the tower is measured too short, it gets its whole width */
function wholeWall(wall: ChurchWall): ChurchWall {
  const { centre } = wall.wall;
  if (Math.hypot(centre.x + 550, centre.z + 214.3) >= 0.15) return wall;
  const line = { from: { x: -552.7, z: -211 }, to: { x: -548.5, z: -214.7 }, base: 55, eave: 69.5 };
  return new ChurchWall(new PlaceWall(line), wall.site);
}

function faceBetween(
  wall: ChurchWall,
  material: Material,
  color: number,
  [bottom, top]: readonly [number, number],
): void {
  const { length } = wall;
  const { base } = wall.wall;
  if (top > bottom + 0.05)
    wall.wall.face(
      wall.site.faces,
      { material, color },
      [-length / 2, length / 2],
      [bottom - base, top - base],
      {
        out: 0.03,
        across: 2.2,
      },
    );
}

const CORNICES = [
  [FIRST_FLOOR_M, 0.35, 0.3],
  [SECOND_FLOOR_M, 0.4, 0.25],
  [66, 0.2, 0.16],
  [67.6, 0.4, 0.3],
] as const;

function drawSurfaces(wall: ChurchWall, isTower: boolean): void {
  const { length } = wall;
  const { base, eave } = wall.wall;
  const { materials } = wall.site;
  const top = isTower ? eave - 0.9 : eave - 0.5;
  if (base < FIRST_FLOOR_M)
    faceBetween(wall, materials.ashlar, 0xf2efe6, [base, Math.min(FIRST_FLOOR_M, eave)]);
  faceBetween(wall, materials.brick, 0xffffff, [Math.max(base, FIRST_FLOOR_M), top]);
  for (const [height, thickness, depth] of CORNICES)
    if (height > base && height < eave - 0.3) wall.band(height, thickness, depth, WHITE_STONE);
  // Eave with brackets
  wall.band(eave - 0.25, 0.35, 0.8, DARK);
  if (length > 3)
    wall.row(0.85, (along) => {
      wall.part('part', [along, eave - 0.65, 0.2], [0.2, 0.55, 0.5], DARK);
    });
}

function drawTowerTop(wall: ChurchWall): void {
  const { length } = wall;
  const { base, isRaised } = wall.wall;
  if (base < 69) wall.band(69.4, 0.45, 0.45, WHITE_STONE);
  if (length > 4.5)
    for (const along of [-1.25, 0, 1.25]) wall.roundWindow([along, 71], [0.95, 2.2], WHITE_STONE);
  else if (length > 2) wall.roundWindow([0, 71], [0.9, 2], WHITE_STONE);
  for (const side of [-1, 1])
    if (!isRaised)
      for (let height = base + 0.6; height < FIRST_FLOOR_M; height += 1.1)
        wall.part('part', [side * (length / 2 - 0.45), height, 0.08], [0.9, 0.7, 0.18], 0xdedace);
}

/** Window with frame and sash, with a pointed (1) or a straight (2) hood */
function drawWindow(
  wall: ChurchWall,
  [along, height]: readonly [number, number],
  [width, tall]: readonly [number, number],
  hood = 0,
): void {
  wall.part('pane', [along, height, 0.07], [width, tall, 1], 0xd0d8dc);
  wall.part('frame', [along, height, 0.05], [width, tall, 1], WHITE_STONE);
  wall.part('sash', [along, height, 0.06], [width, tall, 1], 0xffffff);
  if (hood === 1) {
    wall.part('part', [along, height + tall / 2 + 0.28, 0.14], [width * 1.45, 0.16, 0.4], WHITE_STONE);
    for (const side of [-1, 1])
      wall.part(
        'part',
        [along + side * width * 0.36, height + tall / 2 + 0.6, 0.14],
        [width * 0.86, 0.14, 0.4],
        WHITE_STONE,
        -side * 0.5,
      );
  } else if (hood === 2)
    wall.part('part', [along, height + tall / 2 + 0.16, 0.1], [width * 1.3, 0.34, 0.24], WHITE_STONE);
}

function drawWindows(wall: ChurchWall, isTower: boolean): void {
  const { length } = wall;
  const { base } = wall.wall;
  const hasMiddle = length > 10;
  const step = isTower || length < 4 ? length : hasMiddle ? length / 3.2 : 2.7;
  const margin = hasMiddle ? 1.5 : 0;
  if (base < 56.8)
    wall.row(
      step,
      (along) => {
        drawWindow(wall, [along, 57], [1, 1.7]);
      },
      margin,
    );
  if (base < 60.5)
    wall.row(
      step,
      (along) => {
        drawWindow(wall, [along, 60.5], [1.05, 2.1], 2);
      },
      margin,
    );
  if (isTower || length < 4.2) drawWindow(wall, [0, 65], [1.1, 2.6], 1);
  else
    wall.row(
      step,
      (along) => {
        wall.roundWindow([along, 65], [1.45, 3.5], WHITE_STONE);
        wall.part('sturz', [along, 66.1, 0.06], [1.75, 1.75, 1], 0x9c3f28);
      },
      margin,
    );
}

function drawBalconies(wall: ChurchWall): void {
  const { length } = wall;
  for (const height of [58.95, 62.9]) {
    wall.part('part', [0, height, 0.7], [length - 0.2, 0.16, 1.4], 0x4a4642);
    wall.part('part', [0, height + 1, 1.35], [length - 0.2, 0.07, 0.07], DARK);
    for (let post = -4; post <= 4; post++)
      wall.part('part', [(post * (length - 0.3)) / 8, height + 0.5, 1.35], [0.05, 1, 0.05], DARK);
  }
}

export function drawChristusWall(measured: ChurchWall): void {
  const wall = wholeWall(measured);
  const { length } = wall;
  const { base, eave, ridge, isRaised } = wall.wall;
  if (length < 0.5) return;
  const isTower = eave > TOWER_M;
  drawSurfaces(wall, isTower);
  if (isTower) drawTowerTop(wall);
  if (isRaised || length < 2) return;
  drawWindows(wall, isTower);
  if (!isTower && length > 5.2 && length < 5.8 && eave > 69 && base < 56) drawBalconies(wall);
  if (ridge > eave + 2 && length > 9) {
    const rise = ridge - eave;
    wall.gableEdges({
      rise,
      top: eave + rise / 2,
      out: 0.2,
      thickness: 0.35,
      depth: 0.8,
      color: DARK,
      extra: 0.6,
    });
  }
}

/** Crosses on the towers and the gable */
export function drawChristusCrosses({ batch }: ChurchSite): void {
  for (const [x, z] of [
    [-546.9, -217.1],
    [-566.9, -199.1],
  ] as const)
    batch.part('part', [x, 75.3, z], [0.09, 1.8, 0.09], [0, 0], 0x8fa6a8);
  batch.part('part', [-556.2, 74.2, -207.2], [0.35, 2.4, 0.35], [0.7, 0], 0x9fb3b6);
  batch.part('part', [-556.2, 74.5, -207.2], [1.7, 0.35, 0.35], [0.7, 0], 0x9fb3b6);
}
