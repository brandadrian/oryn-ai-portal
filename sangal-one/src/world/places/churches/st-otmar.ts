import type { ChooseRoof } from '../place-kit/measured-walls';
import { drawCross, type ChurchSite, type ChurchWall } from './church-wall';

const STONE = 0xc9c5b8;
const DARK_STONE = 0xb4b0a3;
const RED = 0xa8442e;

/** St. Otmar (1908): light tower with red louvres and a red helmet, basilica with a ring of chapels */
export const chooseOtmarRoof =
  ({ materials }: ChurchSite): ChooseRoof =>
  (normal, height, x, z) => {
    const isTip = Math.hypot(x + 1291, z - 833) < 2.5 && height > 36;
    return isTip
      ? [materials.copper, 0x6fa392]
      : height > 54
        ? [materials.tiles, 0xa4523a]
        : normal[1] < 0.97
          ? [materials.tiles, 0xc4704c]
          : null;
  };

function drawBelfry(wall: ChurchWall): void {
  const { length } = wall;
  const { eave, ridge } = wall.wall;
  wall.band(41.4, 1.1, 0.5, STONE);
  wall.band(54.2, 0.5, 0.5, STONE);
  for (const side of [-1, 1]) wall.part('part', [(side * length) / 2, 47.8, 0.1], [0.7, 12.6, 0.5], STONE);
  for (const along of length > 3.6 ? [-0.75, 0.75] : [0])
    wall.pointedWindow([along, 47.2], [0.9, 8.6], STONE, { kind: 'laden', tint: RED });
  wall.disc(wall.site.materials.whiteClock, [0, 55.2, 0.14], 1.15);
  const rise = Math.max(3, ridge - eave);
  wall.gableEdges({
    rise,
    top: 54.4 + rise / 2,
    out: 0.05,
    thickness: 0.35,
    depth: 0.5,
    color: DARK_STONE,
    extra: 0.3,
  });
}

function drawTower(wall: ChurchWall): void {
  const { length } = wall;
  const { base, isStreet, centre } = wall.wall;
  for (const side of [-1, 1])
    wall.part('part', [(side * length) / 2, (base + 40) / 2, 0.15], [0.9, 40 - base, 0.8], STONE);
  for (const height of [20, 26.5, 34, 40.6]) wall.band(height, 0.4, 0.4, STONE);
  for (let post = 0; post < 7; post++)
    wall.part('part', [((post - 3) * length) / 7, 42.1, 0.35], [0.14, 1.1, 0.14], STONE);
  wall.part('part', [0, 42.7, 0.35], [length, 0.2, 0.3], STONE);
  wall.pointedWindow([0, 37], [1, 3.6], STONE);
  wall.pointedWindow([0, 30.2], [0.6, 2.6], STONE);
  wall.pointedWindow([0, 23], [0.6, 2.4], STONE);
  if (isStreet && Math.abs(centre.x + 1321.8) < 0.5) {
    wall.pointedWindow([0, base + 2.1], [1.9, 4.2], DARK_STONE, { kind: 'spitztor' });
    wall.part('part', [0, base + 4.9, 0.3], [3, 0.3, 0.8], DARK_STONE);
  }
}

function drawNave(wall: ChurchWall): void {
  const { length } = wall;
  const { base, eave } = wall.wall;
  wall.band(base + 0.8, 1.6, 0.25, DARK_STONE);
  wall.band(eave - 0.25, 0.5, 0.45, STONE);
  const isTall = eave > 30;
  const height = isTall ? 25.4 : 22.3;
  const tall = isTall ? 9.5 : 4.6;
  if (length > 2.8)
    wall.pointedWindow([0, height], [Math.min(2, length * 0.42), tall], STONE, {
      kind: length > 4.3 ? 'spitzgross' : 'spitzfenster',
    });
  for (const side of [-1, 1]) {
    const top = isTall ? 30 : 24.4;
    wall.part('part', [(side * length) / 2, (base + top) / 2, 0.35], [0.75, top - base, 1], STONE);
    wall.part('part', [(side * length) / 2, top, 0.3], [0.8, 0.5, 0.9], DARK_STONE);
  }
}

export function drawOtmarWall(wall: ChurchWall): void {
  const { base, eave, isRaised } = wall.wall;
  if (wall.length < 2.3) return;
  if (eave > 50) drawBelfry(wall);
  else if (eave > 38) drawTower(wall);
  else if (isRaised && base > 27) {
    wall.band(eave - 0.25, 0.45, 0.4, STONE);
    wall.row(4.5, (along) => {
      for (const shift of [-0.55, 0.55]) wall.pointedWindow([along + shift, 31.2], [0.8, 2.7], STONE);
    });
  } else if (eave - base > 5 && !isRaised) drawNave(wall);
}

export function drawOtmarCrosses({ batch }: ChurchSite): void {
  drawCross(batch, [-1318.2, 85.2, 852.1], 0.4);
  drawCross(batch, [-1291, 50, 833], 0.4);
}
