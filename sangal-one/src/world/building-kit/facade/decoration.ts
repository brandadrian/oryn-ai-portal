// Cornices, beams, balconies, dormers and lanterns
import type { HouseStyle } from '../house-style';
import type { FacadeSite } from './facade-site';
import { drawWindow, type Columns } from './windows';

const SIDES = [-1, 1] as const;
const RAIL_COLOR = 0x24262a;
const LAMP_COLOR = 0x1e2224;
const LAMP_GLASS_COLOR = 0xf2ead2;
const GUTTER_COLOR = 0x5a4c40;
const CORNER_STONE_M = 0.62;

/** Balcony below a window of an upper floor. */
export function drawBalcony(
  { frame, style, windowHeight }: FacadeSite,
  along: number,
  up: number,
  width: number,
) {
  const [floor, rail, middle] = [
    up - windowHeight / 2 - 0.2,
    up - windowHeight / 2 + 0.82,
    up - windowHeight / 2 + 0.34,
  ];
  frame.part('part', [along, floor, 0.5], [width * 1.9, 0.14, 1], style.stone);
  frame.part('part', [along, rail, 0.95], [width * 1.9, 0.06, 0.06], RAIL_COLOR);
  for (let i = 0; i < 9; i++)
    frame.part('trim', [along + (i / 8 - 0.5) * width * 1.84, middle, 0.95], [0.03, 0.95, 0.03], RAIL_COLOR);
  for (const side of SIDES) {
    frame.part('part', [along + side * width * 0.94, rail, 0.5], [0.05, 0.06, 0.95], RAIL_COLOR);
    frame.part('part', [along + side * width * 0.94, middle, 0.5], [0.03, 0.95, 0.03], RAIL_COLOR);
    frame.part(
      'part',
      [along + side * width * 0.6, up - windowHeight / 2 - 0.42, 0.25],
      [0.16, 0.34, 0.4],
      style.stone,
    );
  }
}

/** Cornice below every row of windows. */
export function drawBands({ frame, style, floors, windowUp, windowHeight }: FacadeSite): void {
  for (let floor = 0; floor < floors; floor++)
    frame.part(
      'part',
      [0, windowUp(floor) - windowHeight / 2 - 0.16, 0.05],
      [frame.length, 0.12, 0.12],
      style.stone,
    );
}

export function drawDormers(site: FacadeSite, count: number): void {
  const { frame, style, height } = site;
  const { length } = frame;
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) * length) / count - length / 2;
    frame.part('part', [along, height + 1.05, -0.7], [1.35, 1.5, 2.2], style.dormerColor ?? 0x6b5148);
    drawWindow(site, { along, up: height + 1.1, width: 0.85, height: 1.05, out: -0.68 });
    frame.part('hip', [along, height + 1.78, -2.4], [1.5, 0.7, 1.45], 0x6a4536);
  }
}

/** How many dormers the roof above this wall gets. */
export function countDormers({ wall, style, frame, height }: FacadeSite): number {
  if (style.isOwn) return wall.isMain ? (style.dormers ?? 0) : 0;
  const isEaveSide = wall.ridge - wall.base - height < 0.8;
  const isOpenRoof = wall.hasTiles && wall.isAtStreet && !wall.isRaised;
  return style.hasAttic && isOpenRoof && isEaveSide && frame.length > 5 ? Math.floor(frame.length / 4.2) : 0;
}

/** Lantern on a curved arm. */
export function drawWallLamp({ frame }: FacadeSite, along: number, up: number): void {
  frame.part('part', [along, up, 0.58], [0.05, 0.05, 1.15], LAMP_COLOR);
  frame.part('part', [along, up - 0.45, 0.06], [0.07, 1, 0.07], LAMP_COLOR);
  frame.part('part', [along, up - 0.25, 0.36], [0.04, 0.04, 0.72], LAMP_COLOR);
  frame.part('part', [along, up + 0.12, 1.15], [0.3, 0.05, 0.34], LAMP_COLOR);
  frame.part('part', [along, up + 0.42, 1.15], [0.27, 0.5, 0.28], LAMP_GLASS_COLOR);
  for (const side of SIDES)
    for (const out of [1.01, 1.29])
      frame.part('trim', [along + side * 0.14, up + 0.42, out], [0.035, 0.52, 0.035], LAMP_COLOR);
  frame.part('bell', [along, up + 0.68, 0.98], [0.38, 0.34, 0.36], LAMP_COLOR);
}

/** Beams of a timber house. */
export function drawBeams(
  { frame, style, height, ground, floors, floorHeight }: FacadeSite,
  columns: Columns,
): void {
  const { length } = frame;
  const { count, step, windowWidth } = columns;
  for (let i = 0; i <= floors; i++)
    frame.part('part', [0, ground + 0.05 + i * floorHeight, 0.04], [length, 0.2, 0.1], style.beam);
  for (let j = 0; j <= count; j++) {
    const along = Math.max(-length / 2 + 0.1, Math.min(length / 2 - 0.1, j * step - length / 2));
    frame.part('part', [along, (ground + height) / 2, 0.035], [0.17, height - ground, 0.09], style.beam);
  }
  const reach = Math.max(0.2, (step - windowWidth) / 2 - 0.2);
  const brace = Math.hypot(floorHeight - 0.2, reach);
  for (let i = 0; i < floors; i++)
    for (const column of [0, count - 1]) {
      const side = column ? 1 : -1;
      const along = columns.at(column) + side * (windowWidth / 2 + 0.16 + reach / 2);
      const up = ground + 0.05 + floorHeight * (i + 0.5);
      const tilt = -side * Math.atan2(reach, floorHeight - 0.2);
      frame.part('part', [along, up, 0.03], [0.13, brace, 0.07], style.beam, tilt);
    }
}

/** Cornice above the ground floor and the stones at the corners of a town house. */
export function drawCornices({ frame, style, height, ground, floors, floorHeight }: FacadeSite): void {
  const { length } = frame;
  frame.part('part', [0, ground + 0.02, 0.07], [length, 0.24, 0.18], style.stone);
  if (style.kind !== 'city') return;
  for (const side of SIDES)
    for (let i = 0; i < (height - ground) / CORNER_STONE_M; i++) {
      const [inset, width] = i % 2 ? [0.22, 0.44] : [0.3, 0.6];
      frame.part(
        'trim',
        [side * (length / 2 - inset), ground + 0.45 + i * CORNER_STONE_M, 0.03],
        [width, 0.54, 0.07],
        style.stone,
      );
    }
  if (floors > 2)
    frame.part(
      'part',
      [0, ground + 0.1 + floorHeight * (floors - 1), 0.05],
      [length, 0.13, 0.13],
      style.stone,
    );
}

export function drawEaves({ frame, style, wall, height }: FacadeSite): void {
  const { length } = frame;
  frame.part('part', [0, height - 0.14, 0.1], [length + 0.1, 0.3, 0.26], corniceColor(style));
  if (!wall.isBare) frame.part('part', [0, height + 0.02, 0.26], [length + 0.3, 0.12, 0.6], GUTTER_COLOR);
}

export const corniceColor = ({ kind, beam, stone }: HouseStyle): number => (kind === 'timber' ? beam : stone);
