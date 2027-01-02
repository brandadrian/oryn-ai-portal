import type { ChooseRoof } from '../place-kit/measured-walls';
import { drawCross, type ChurchSite, type ChurchWall } from './church-wall';

const STONE = 0xc4b18b;
const DARK_STONE = 0xb19c76;
const TOWER_M = 34;
const NAVE_M = 15;

/** St. Leonhard (1887): tower to the street with a clock in the gable, slate helmet, colourful tiled roof */
export const chooseLeonhardRoof =
  ({ materials }: ChurchSite): ChooseRoof =>
  (normal, height) =>
    height > 34 || (normal[1] < 0.42 && height > 26)
      ? [materials.slate, 0x6a6f72]
      : height > 13.5 && normal[1] < 0.95
        ? [materials.diamondTiles, 0xffffff, 4.2]
        : null;

const TOWER_BANDS = [
  [10.5, 0.35],
  [16, 0.5],
  [22.4, 0.35],
  [29.2, 0.5],
  [35.9, 0.5],
] as const;

function drawTowerCorners(wall: ChurchWall): void {
  const { length } = wall;
  const { base } = wall.wall;
  for (const side of [-1, 1]) {
    const along = side * (length / 2 - 0.35);
    wall.part('part', [along, (base + 16) / 2, 0.3], [1.1, 16 - base, 1], STONE);
    wall.part('part', [along, 22.6, 0.16], [1, 13.4, 0.7], STONE);
    wall.part('part', [along, 32.6, 0.08], [0.8, 7, 0.4], STONE);
  }
}

function drawTower(wall: ChurchWall): void {
  const { materials } = wall.site;
  const { base, isStreet, isRaised } = wall.wall;
  drawTowerCorners(wall);
  for (const [height, thickness] of TOWER_BANDS) wall.band(height, thickness, 0.5, DARK_STONE);
  for (const along of [-1.15, 1.15])
    wall.pointedWindow([along, 32.3], [1.2, 5.2], STONE, { kind: 'laden', tint: 0x6b5a48 });
  for (const along of [-1, 1]) wall.pointedWindow([along, 25.6], [0.5, 2.8], STONE);
  wall.pointedWindow([0, 19.2], [0.7, 3.2], STONE);
  wall.disc(materials.redClock, [0, 38.5, 0.16], 1.45);
  const slope = Math.atan2(7.4, 3.6);
  for (const side of [-1, 1])
    wall.part('part', [side * 1.8, 39.9, 0.1], [8.1, 0.45, 0.5], DARK_STONE, -side * slope);
  if (isStreet && !isRaised) {
    wall.pointedWindow([0, base + 2.5], [2.5, 5.2], DARK_STONE, { kind: 'spitztor' });
    wall.part('spitzrahmen', [0, base + 2.7, 0.3], [3, 2.15, 2.2], STONE);
    for (const side of [-1, 1])
      wall.part('part', [side * 1.35, base + 6.8, 0.55], [3.6, 0.3, 0.9], DARK_STONE, -side * 0.95);
    wall.part('part', [0, base + 0.2, 1], [4.4, 0.4, 1.6], DARK_STONE);
  } else wall.pointedWindow([0, 13.2], [1.1, 3.6], STONE);
}

function drawGable(wall: ChurchWall): void {
  const { length } = wall;
  const { base, eave, ridge } = wall.wall;
  wall.pointedWindow([0, 15.4], [4.4, 11.5], STONE, { kind: 'spitzgross' });
  for (const side of [-1, 1]) {
    wall.part('part', [side * (length / 2 - 0.3), (base + 19) / 2, 0.5], [1, 19 - base, 1.2], STONE);
    const rise = ridge - eave;
    wall.part(
      'part',
      [(side * length) / 4, eave + rise / 2 + 0.1, 0.05],
      [Math.hypot(length / 2, rise) + 0.3, 0.4, 0.6],
      DARK_STONE,
      -side * Math.atan2(rise, length / 2),
    );
  }
  wall.disc(wall.site.materials.rose, [0, 23.6, 0.12], 1);
}

function drawNave(wall: ChurchWall): void {
  const { length } = wall;
  const { base, eave, ridge, isRaised } = wall.wall;
  wall.band(Math.max(base, 7) + 0.7, 1.4, 0.3, DARK_STONE);
  wall.band(eave - 0.3, 0.6, 0.5, STONE);
  const height = Math.max(base + 4.5, 13.6);
  const tall = Math.min(8, (eave - height) * 1.5);
  if (isRaised && base > 14) return;
  if (length > 8) {
    if (ridge > eave + 4) drawGable(wall);
    else {
      const step = wall.row(4.6, (along) => {
        wall.pointedWindow([along, height], [2, tall], STONE, { kind: 'spitzfenster' });
      });
      for (let along = -length / 2; along <= length / 2 + 0.1; along += step) {
        wall.part('part', [along, (base + 17) / 2, 0.5], [0.8, 17 - base, 1.1], STONE);
        wall.part('part', [along, 17.2, 0.35], [0.9, 0.35, 0.9], DARK_STONE);
      }
    }
  } else if (length > 2.4) {
    wall.pointedWindow([0, height], [Math.min(1.5, length * 0.42), tall], STONE);
    for (const side of [-1, 1])
      wall.part('part', [(side * length) / 2, (base + 17) / 2, 0.25], [0.7, 17 - base, 0.8], STONE);
  }
}

export function drawLeonhardWall(wall: ChurchWall): void {
  const { length } = wall;
  const { base, eave } = wall.wall;
  if (length < 1.6) return;
  if (eave > TOWER_M) {
    if (length >= 5) drawTower(wall);
  } else if (eave > NAVE_M) drawNave(wall);
  else if (eave - base > 3 && length > 2) {
    wall.band(eave - 0.2, 0.4, 0.3, DARK_STONE);
    wall.roundWindow([0, (base + eave) / 2], [0.9, 2.2], STONE);
  }
}

/** Corner pinnacles on the tower helmet, and the cross */
export function drawLeonhardSpire({ batch }: ChurchSite): void {
  const [x, z] = [-886.2, 462.2];
  for (let corner = 0; corner < 4; corner++) {
    const turn = ((31 + 45 + 90 * corner) * Math.PI) / 180;
    batch.part(
      'hip',
      [x + 4.6 * Math.cos(turn), 36.2, z + 4.6 * Math.sin(turn)],
      [1.1, 4.6, 1.1],
      [-0.54, 0],
      0x6f9482,
    );
    batch.part(
      'part',
      [x + 4.6 * Math.cos(turn), 34.6, z + 4.6 * Math.sin(turn)],
      [1.1, 3.4, 1.1],
      [-0.54, 0],
      STONE,
    );
  }
  drawCross(batch, [x, 69.2, z], 0.5, 0x7fa08e);
}
