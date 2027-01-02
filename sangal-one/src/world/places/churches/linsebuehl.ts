import type { ChooseRoof } from '../place-kit/measured-walls';
import { drawCross, type ChurchSite, type ChurchWall } from './church-wall';

const STONE = 0xe9e5d8;
const DARK_STONE = 0xb9b3a3;
const COPPER = 0x6fa392;
const LANTERN_M = 36.5;

/** Linsebühl (1897): neo-renaissance, high bell tower with a blue clock and a green lantern, curved gable */
export const chooseLinsebuehlRoof =
  ({ materials }: ChurchSite): ChooseRoof =>
  (normal, height) =>
    height > 37
      ? [materials.copper, COPPER]
      : height > 35
        ? [materials.ashlar, 0xe2ddcf]
        : normal[1] < 0.95
          ? [materials.slate, height < 12.8 ? 0x51565a : 0x6d6a66]
          : null;

const TOWER_BANDS = [
  [6.2, 0.5, 0.5],
  [13.6, 0.9, 0.9],
  [24, 0.5, 0.6],
  [30.2, 0.6, 0.7],
  [35.6, 0.8, 1.1],
] as const;

function drawTowerSides(wall: ChurchWall): void {
  const { length } = wall;
  const { base, isRaised } = wall.wall;
  for (const side of [-1, 1]) {
    wall.part('part', [side * (length / 2 - 0.5), 19, 0.14], [1, 10.4, 0.35], STONE);
    wall.part('part', [side * (length / 2 - 0.5), 27.2, 0.12], [0.9, 5.6, 0.3], STONE);
    wall.part('part', [side * (length / 2 - 0.45), 33, 0.12], [0.8, 4.6, 0.3], STONE);
    if (!isRaised)
      for (let height = base + 0.7; height < 13; height += 1.3)
        wall.part('part', [side * (length / 2 - 0.6), height, 0.1], [1.3, 0.72, 0.26], DARK_STONE);
    wall.part('part', [side * (length / 2 - 0.35), 36.9, -0.3], [0.75, 2.4, 0.75], STONE);
    wall.site.batch.part(
      'kugel',
      wall.wall.at(side * (length / 2 - 0.35), 38.4 - base, -0.3),
      [0.6, 0.6, 0.6],
      [wall.wall.turn, 0],
      STONE,
    );
  }
}

function drawTower(wall: ChurchWall): void {
  const { length } = wall;
  const { base, isRaised, centre } = wall.wall;
  for (const [height, thickness, depth] of TOWER_BANDS) wall.band(height, thickness, depth, STONE);
  drawTowerSides(wall);
  for (const along of [-0.85, 0.85])
    wall.roundWindow([along, 18.6], [1.1, 7.4], STONE, { kind: 'laden', tint: 0x6d6f6c });
  wall.part('augenring', [0, 23, 0.1], [1, 1, 2], STONE);
  wall.part('auge', [0, 23, 0.14], [0.9, 0.9, 1], 0x8fa0aa);
  wall.disc(wall.site.materials.blueClock, [0, 27.2, 0.2], 1.75);
  for (const along of [-1.5, 0, 1.5])
    wall.roundWindow([along, 32.9], [1, 3], STONE, { kind: 'arch', tint: 0x5a646a });
  // Small gable above the bells
  wall.part('part', [0, 37, -0.2], [length * 0.55, 2, 0.5], STONE);
  for (const side of [-1, 1])
    wall.part('part', [side * 0.95, 38.6, -0.15], [2.4, 0.3, 0.6], DARK_STONE, -side * 0.7);
  if (!isRaised) {
    wall.roundWindow([0, 9.9], [1.3, 3.4], STONE);
    wall.roundWindow([0, base + 2.4], [1.5, 3.6], STONE, { kind: centre.z > -252 ? 'tor' : 'arch' });
  }
}

/** Long side with two cross gables */
function drawLongSide(wall: ChurchWall): void {
  wall.row(wall.length / 3, (along, index) => {
    if (index === 1) {
      for (const shift of [-1.3, 1.3]) wall.roundWindow([along + shift, 9.6], [1.7, 5], STONE);
    } else {
      wall.disc(wall.site.materials.rose, [along, 11, 0.18], 1.7);
      for (const shift of [-1.9, 0, 1.9]) wall.roundWindow([along + shift, 8], [0.9, 2.6], STONE);
      for (const side of [-1, 1])
        wall.part('part', [along + side * 1.9, 15.2, 0.1], [5, 0.35, 0.5], DARK_STONE, -side * 0.8);
    }
    for (const side of [-1, 1]) wall.roundWindow([along + side * 1.3, 2.3], [1.2, 3], STONE);
  });
}

function drawGableTop(wall: ChurchWall): void {
  for (const side of [-1, 1]) {
    wall.part('part', [side * 3.9, 14.4, 0.15], [3.2, 0.5, 0.7], STONE, -side * 0.95);
    wall.part('part', [side * 2.1, 16.9, 0.15], [2.6, 0.5, 0.7], STONE, -side * 0.5);
    wall.part('kugel', [side * 5, 13.9, 0.1], [0.8, 0.8, 0.8], STONE);
  }
  wall.part('part', [0, 16, 0.05], [2.9, 5.4, 0.5], 0xd9d4c6);
  wall.part('part', [0, 18.8, 0.15], [3.4, 0.35, 0.8], STONE);
  wall.roundWindow([0, 16.2], [1.1, 3], STONE, { kind: 'nische', tint: 0x8f8a7c });
  wall.part('part', [0, 20, 0.1], [2, 2.2, 0.6], STONE);
  for (const side of [-1, 1])
    wall.part('part', [side * 0.65, 21.5, 0.1], [1.7, 0.3, 0.8], DARK_STONE, -side * 0.75);
  wall.part('kugel', [0, 22.6, 0.1], [0.7, 0.7, 0.7], STONE);
}

/** Gable front with rose window, three portals and a curved top */
function drawFront(wall: ChurchWall): void {
  const { base } = wall.wall;
  wall.disc(wall.site.materials.rose, [0, 9.6, 0.22], 2.3);
  for (const along of [-3, 0, 3]) {
    wall.roundWindow([along, base + 2.3], [1.7, 4.2], STONE, { kind: 'tor' });
    wall.part('augenring', [along, 5, 0.1], [0.7, 0.7, 2], STONE);
  }
  for (const along of [-4.5, -1.5, 1.5, 4.5])
    wall.part('part', [along, base + 2.9, 0.3], [0.55, 5.8, 0.6], STONE);
  wall.part('part', [0, base + 0.15, 1], [10, 0.3, 2], DARK_STONE);
  drawGableTop(wall);
}

function drawNave(wall: ChurchWall): void {
  const { length } = wall;
  const { base, eave, ridge, isRaised } = wall.wall;
  const hasGable = ridge > 15;
  if (!isRaised) {
    wall.band(base + 0.7, 1.4, 0.3, DARK_STONE);
    for (const side of [-1, 1])
      for (let height = base + 2; height < Math.min(eave, 12) - 0.5; height += 1.3)
        wall.part('part', [side * (length / 2 - 0.45), height, 0.08], [1, 0.72, 0.22], STONE);
  }
  wall.band(6.2, 0.45, 0.4, STONE);
  wall.band(eave > 12 ? 12.8 : eave, 0.5, 0.6, STONE);
  if (hasGable && length > 12) drawLongSide(wall);
  else if (hasGable) drawFront(wall);
}

function drawLowWall(wall: ChurchWall): void {
  const { length } = wall;
  const { base, eave } = wall.wall;
  wall.band(base + 0.7, 1.4, 0.3, DARK_STONE);
  wall.band(6.2, 0.4, 0.4, STONE);
  wall.band(eave - 0.2, 0.5, 0.6, STONE);
  for (const along of length > 4.5 ? [-1.1, 1.1] : [0]) wall.roundWindow([along, 3.3], [1, 3.4], STONE);
  wall.roundWindow([0, 7.6], [0.8, 1.5], STONE);
}

export function drawLinsebuehlWall(wall: ChurchWall): void {
  const { length } = wall;
  const { base, eave, ridge } = wall.wall;
  if (base > LANTERN_M) {
    wall.wall.face(
      wall.site.faces,
      { material: wall.site.materials.copper, color: COPPER },
      [-length / 2, length / 2],
      [0, eave - base],
      { out: 0.05 },
    );
    if (length > 1)
      wall.roundWindow([0, (base + eave) / 2], [length * 0.5, (eave - base) * 0.7], 0x86b5a4, {
        kind: 'arch',
        tint: 0x3a4448,
      });
  }
  if (length < 2.2 || base > LANTERN_M) return;
  if (eave > 30) drawTower(wall);
  else if (eave > 12 || ridge > 12) drawNave(wall);
  else if (eave > 6 && length > 3) drawLowWall(wall);
}

export const drawLinsebuehlCross = ({ batch }: ChurchSite): void => {
  drawCross(batch, [715.6, 51.4, -253.8], 0.6);
};
