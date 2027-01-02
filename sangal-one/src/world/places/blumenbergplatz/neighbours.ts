import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import type { WallFrame } from '../../building-kit/wall-frame';
import { wallsOfMeasuredHouse } from '../measured-walls';
import { drawWindow, readWall, type HouseSite } from './house-walls';

type Houses = BlumenbergplatzContent['houses'];

const WHITE = 0xffffff;
const CREAM = 0xf3f1ea;
const MULLION = 0x7c8587;
const PANEL = 0x39434b;
const LIGHT = 0xdfe4e6;
const STEEL_BLUE = 0x8796a2;
const BRICK = 0xa4563c;
const COPPER = 0x7aa491;

interface Bays {
  count: number;
  width: number;
  isLong: boolean;
}

/** Shop windows with the signs on the long ground floor */
function drawShops(
  site: HouseSite,
  frame: WallFrame,
  { count, width }: Bays,
  signs: Houses['longBuilding']['signs'],
): void {
  const { length } = frame;
  const shopWindows = site.tools.kit.materials.shopWindows;
  for (let j = 0; j < count; j++) {
    const along = (j + 0.5) * width - length / 2;
    const glass = shopWindows[j % 4 === 1 ? 5 : j % 3];
    if (glass)
      frame.face(glass, [along - width / 2 + 0.2, along + width / 2 - 0.2], [0.35, 2.9], 0.04, [1, 1]);
    frame.part('part', [along, 2.95, 0.08], [width - 0.3, 0.1, 0.1], MULLION);
    frame.part('part', [along, 1.6, 0.08], [0.07, 2.6, 0.08], MULLION);
  }
  for (let j = 0; j <= count; j++)
    frame.part(
      'part',
      [Math.max(-length / 2 + 0.2, Math.min(length / 2 - 0.2, j * width - length / 2)), 1.75, 0.16],
      [0.38, 3.5, 0.3],
      CREAM,
    );
  frame.part('part', [0, 3.3, 0.2], [length, 0.55, 0.34], CREAM);
  for (const sign of signs)
    frame.face(
      site.tools.kit.signs.get(sign.text, sign.color, sign.textColor),
      sign.along,
      [3.05, 3.55],
      0.39,
    );
}

/** Wide window with a balcony in front, at both ends of the long front */
function drawBalcony(
  frame: WallFrame,
  { count, width }: Bays,
  [j, y, floorHeight]: readonly [number, number, number],
): void {
  const along = (j + 0.5) * width - frame.length / 2;
  const size = [width * 0.72, floorHeight * 0.78, 1] as const;
  frame.part('pane', [along, y + 0.05, 0.05], size, WHITE);
  frame.part('sash', [along, y + 0.05, 0.03], size, WHITE);
  frame.part('frameFar', [along, y + 0.05, 0.05], size, CREAM);
  frame.part('part', [along, y - floorHeight / 2 + 0.06, 0.6], [width + 0.02, 0.16, 1.25], 0xe9e2cf);
  frame.part('part', [along, y - floorHeight / 2 + 0.56, 1.18], [width + 0.02, 0.9, 0.1], 0xf1e8d0);
  if (j === 0 || j === count - 1)
    frame.part(
      'part',
      [along + (j ? 1 : -1) * (width / 2 - 0.04), y - floorHeight / 2 + 0.56, 0.6],
      [0.09, 0.9, 1.2],
      0xf1e8d0,
    );
}

/** One or, on the long front, three narrow windows in a bay */
function drawBayWindows(
  frame: WallFrame,
  { width, isLong }: Bays,
  [along, y]: readonly [number, number],
): void {
  for (const share of isLong ? [-1, 0, 1] : [0])
    drawWindow(frame, [along + share * width * 0.3, y], [isLong ? width * 0.27 : 1.2, 1.5], {
      stone: 0xe2dccb,
      sash: 0xfafaf5,
      blinds: 0.2,
    });
}

/** The floors above the ground floor: balconies at both ends of the long front, windows in between */
function drawFloors(frame: WallFrame, bays: Bays): void {
  const { length, height } = frame;
  const { count, width, isLong } = bays;
  const floorHeight = isLong ? 2.85 : height / Math.round(height / 3);
  const floors = isLong ? 3 : Math.round(height / 3);
  const bottom = isLong ? 3.85 : 0.3;
  for (let i = 0; i < floors; i++)
    for (let j = 0; j < count; j++) {
      const [along, y] = [(j + 0.5) * width - length / 2, bottom + floorHeight * (i + 0.5)];
      if (isLong && (j < 2 || j > count - 3)) drawBalcony(frame, bays, [j, y, floorHeight]);
      else drawBayWindows(frame, bays, [along, y]);
    }
  for (let i = 1; isLong && i < floors; i++)
    frame.part('part', [0, bottom + floorHeight * i + 0.04, 0.04], [length, 0.1, 0.1], 0xded6c2);
}

/** Blumenbergplatz 5/7: light long building of the post-war years, glazed below */
export function drawLongBuilding(site: HouseSite, { houseId, signs }: Houses['longBuilding']): void {
  for (const measured of wallsOfMeasuredHouse(site.city, houseId)) {
    const { frame, base } = readWall(site.batch, measured);
    const { length, height } = frame;
    if (length < 2 || height < 3) continue;
    const count = Math.max(1, Math.round(length / 3.3));
    const bays: Bays = { count, width: length / count, isLong: length > 30 && base < 8 };
    if (bays.isLong) drawShops(site, frame, bays, signs);
    drawFloors(frame, bays);
    frame.part('part', [0, height - 0.12, 0.3], [length + 0.5, 0.22, 0.8], 0x6a5346);
  }
}

/** One floor of blue grey panels and bands of windows */
function drawPanelFloor(
  frame: WallFrame,
  [i, floorHeight]: readonly [number, number],
  columns: number,
): void {
  const { length } = frame;
  const width = length / columns;
  const y = floorHeight * (i + 0.56);
  frame.part('part', [0, y, 0.03], [length - 0.3, 1.75, 0.05], PANEL);
  for (let j = 0; j < columns; j++) {
    const along = (j + 0.5) * width - length / 2;
    frame.part('pane', [along, y, 0.07], [width - 0.16, 1.6, 1], (j * 7 + i * 3) % 5 ? WHITE : 0xc3cbd0);
    frame.part('trim', [along + width / 2, y, 0.09], [0.1, 1.75, 0.08], LIGHT);
  }
  frame.part('part', [0, y - floorHeight / 2 + 0.1, 0.05], [length, 0.06, 0.05], STEEL_BLUE);
  for (let j = 0; j < columns; j += 2)
    frame.part(
      'trim',
      [j * width - length / 2, y - floorHeight * 0.42, 0.05],
      [0.04, 0.75, 0.04],
      STEEL_BLUE,
    );
}

/** Blumenbergplatz 9: blue grey panels and bands of windows on the terrace wall */
export function drawTerraceHouse(site: HouseSite, { houseId, sign }: Houses['terrace']): void {
  for (const measured of wallsOfMeasuredHouse(site.city, houseId)) {
    const { frame, base, isRaised } = readWall(site.batch, measured);
    const { length, height } = frame;
    if (length < 1.6 || height < 2.4) continue;
    const floors = Math.max(1, Math.round(height / 3.5));
    const columns = Math.max(1, Math.round(length / 1.65));
    for (let i = 0; i < floors; i++) drawPanelFloor(frame, [i, height / floors], columns);
    frame.part('part', [0, height - 0.1, 0.12], [length + 0.1, 0.3, 0.3], LIGHT);
    if (base < 8 && !isRaised) {
      frame.part('part', [0, -0.5, 0.3], [length, 3.2, 0.5], 0xa8a69d);
      if (length > 11.5 && length < 12.5)
        frame.face(
          site.tools.kit.signs.get(sign.text, sign.color, sign.textColor),
          [-2, 2],
          [1.2, 1.7],
          0.58,
        );
    }
  }
}

/** Unterer Graben 1: dormers with pointed copper green helmets and red brick arches over the ground floor */
export function drawLowerGraben(site: HouseSite, houseId: string): void {
  const walls = site.city.houses.filter((house) => String(house[0]) === houseId).flatMap((house) => house[6]);
  for (const measured of walls) {
    const { frame, isRaised } = readWall(site.batch, measured);
    const { length, height } = frame;
    if (isRaised || length < 5 || height < 12) continue;
    const dormers = Math.max(1, Math.round(length / 3.1));
    for (let j = 0; j < dormers; j++) {
      const along = ((j + 0.5) * length) / dormers - length / 2;
      frame.part('part', [along, height + 1, -0.5], [1.25, 1.7, 1.5], 0xb9b6aa);
      frame.part('pane', [along, height + 1, 0.27], [0.72, 1.15, 1], WHITE);
      frame.part('sash', [along, height + 1, 0.26], [0.72, 1.15, 1], WHITE);
      frame.part('hip', [along, height + 1.85, -1.1], [1.15, 1.5, 1.25], COPPER);
      frame.part('part', [along, height + 3.5, -0.55], [0.06, 0.7, 0.06], COPPER);
    }
    const ground = Math.min(4.3, height * 0.4);
    frame.part('part', [0, ground + 0.34, 0.08], [length, 0.16, 0.12], BRICK);
    for (let i = 1; i < 4; i++)
      frame.part(
        'part',
        [0, ground + 0.15 + ((height - ground - 0.35) / 4) * i - 0.28, 0.05],
        [length, 0.14, 0.08],
        BRICK,
      );
  }
}
