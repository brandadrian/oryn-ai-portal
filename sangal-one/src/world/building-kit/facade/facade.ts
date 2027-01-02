import type { BuildingKit } from '../building-kit';
import type { CityBatch } from '../city-batch';
import { pickOne, type HouseStyle, type OrielLook } from '../house-style';
import { drawCornerPiece } from './corner-piece';
import {
  countDormers,
  drawBalcony,
  drawBands,
  drawBeams,
  drawCornices,
  drawDormers,
  drawEaves,
  drawWallLamp,
} from './decoration';
import { CORNER_PIECE_M, createSite, drawWall, type FacadeSite, type FacadeWall } from './facade-site';
import { drawOriel } from './oriel';
import { drawShopFront } from './shop-window';
import { drawWeathering } from './weathering';
import { divideIntoColumns, drawFloorWindow, drawWindow, type Columns } from './windows';

const LOWEST_CORNER_M = 6;
const PLINTH_COLOR = 0x9d9484;
const DOOR_COLORS = [0x4a3323, 0x31463c, 0x59332a, 0x3c4650];
const PLATE = { color: '#20282c', textColor: '#e8c66a', bracket: 0x26282a };

/**
 * Draws one side of a house: windows, shutters, cornices, oriel, balconies and the ground floor with shops or a door.
 * The parts take their random numbers from the style one after the other, so their order must not change.
 */
export function drawFacade(kit: BuildingKit, batch: CityBatch, wall: FacadeWall, style: HouseStyle): void {
  const site = createSite(kit, batch, wall, style);
  const { frame, height } = site;
  if (frame.length < CORNER_PIECE_M) {
    if (wall.isRaised || frame.height < LOWEST_CORNER_M) drawWall(site, style.wall, [0, frame.height]);
    else drawCornerPiece(site);
    return;
  }
  const columns = divideIntoColumns(site);
  drawWall(site, style.wall, [site.hasShop ? site.ground : 0, height]);
  if (style.hasMural) drawMural(site);
  drawUpperFloors(site, columns);
  drawMainDecoration(site);
  if (style.kind === 'timber') drawBeams(site, columns);
  else drawCornices(site);
  drawEaves(site);
  drawGableWindow(site, columns);
  if (wall.isMain && style.plate) drawPlate(site, style.plate);
  if (site.hasShop) drawShopFront(site);
  else if (!wall.isRaised) drawHomeFloor(site, columns);
  drawWeathering(site);
}

function drawMural({ frame, kit, ground, height }: FacadeSite): void {
  frame.face(kit.mural, [-frame.length / 2, frame.length / 2], [ground, height], 0.01);
}

function drawUpperFloors(site: FacadeSite, columns: Columns): void {
  const { frame, style, wall, floors, windowUp, windowHeight } = site;
  const { count, step, windowWidth } = columns;
  const hasBalconies =
    !style.isOwn &&
    wall.isAtStreet === true &&
    style.kind === 'city' &&
    frame.length > 7 &&
    style.random() < 0.6;
  const isBalconyColumn = (column: number) => column === Math.floor(count / 2) || (count > 5 && column === 1);
  const oriel = orielOf(site);
  for (let floor = 0; floor < floors; floor++)
    for (let column = 0; column < count; column++) {
      const along = columns.at(column);
      const up = windowUp(floor);
      if (oriel && isBehindOriel(site, columns, oriel, { floor, along })) continue;
      drawFloorWindow(site, step, { along, up, width: windowWidth, height: windowHeight });
      if (hasBalconies && isBalconyColumn(column) && floor < floors - 1)
        drawBalcony(site, along, up, windowWidth);
    }
}

/** Invented oriels only hang on fronts that are large enough. */
function orielOf({ frame, style, wall, floors }: FacadeSite): OrielLook | undefined {
  const isLargeEnough = style.isOwn === true || (frame.length > 6 && floors > 1);
  return wall.isMain && isLargeEnough ? style.oriel : undefined;
}

function isBehindOriel(
  { frame, style }: FacadeSite,
  { step, windowWidth }: Columns,
  { at, width, floors, from = 0 }: OrielLook,
  { floor, along }: { floor: number; along: number },
): boolean {
  if (floor < from || floor >= from + floors) return false;
  const groupWidth = Math.min((windowWidth * 0.86 + 0.12) * (style.group ?? 1), step * 0.8);
  return Math.abs(along - at * frame.length) < (width + groupWidth) / 2 - 0.1;
}

function drawMainDecoration(site: FacadeSite): void {
  const { frame, style, wall, floors, ground } = site;
  const oriel = orielOf(site);
  if (oriel) drawOriel(site, oriel, style.isOwn ? oriel.floors : Math.min(oriel.floors, floors - 1));
  if (wall.isMain && style.hasBands) drawBands(site);
  drawDormers(site, countDormers(site));
  if (wall.isMain && style.lamp && frame.length > 4)
    drawWallLamp(site, style.lamp * frame.length, ground + 1.3);
}

/** Window in the gable, if the wall goes up to the ridge. */
function drawGableWindow(site: FacadeSite, { windowWidth }: Columns): void {
  const { frame, wall, height, windowHeight } = site;
  const gable = wall.ridge - wall.base - height;
  if (gable <= 2.6 || frame.length <= 4) return;
  const [width, windowTall] = [Math.min(windowWidth, 0.9), Math.min(windowHeight, 1.3)];
  drawWindow(site, { along: 0, up: height + gable * 0.36, width, height: windowTall });
}

/** Board at a right angle to the wall, with the name on both sides. */
function drawPlate({ frame, kit, ground }: FacadeSite, text: string): void {
  const along = -frame.length / 2 + 0.7;
  frame.part('part', [along, ground + 1.1, 0.6], [0.04, 0.04, 1.2], PLATE.bracket);
  const letters = kit.signs.get(text, PLATE.color, PLATE.textColor);
  for (const side of [-1, 1]) {
    const at = (across: number, up: number) =>
      frame.at(along + side * 0.02, ground + 0.7 + up * 0.17, 0.65 - across * 0.55 * side);
    frame.batch.quad(letters, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)]);
  }
}

/** Ground floor of a house without shop: windows and sometimes a door. */
function drawHomeFloor(site: FacadeSite, columns: Columns): void {
  const { frame, style, wall, ground, windowHeight } = site;
  const { random } = style;
  frame.part('part', [0, 0.1, 0.04], [frame.length, 1, 0.1], PLINTH_COLOR);
  const door = wall.isAtStreet || random() < 0.4 ? Math.floor(random() * columns.count) : -1;
  const height = Math.min(windowHeight, ground * 0.44);
  for (let column = 0; column < columns.count; column++) {
    const along = columns.at(column);
    if (column === door) {
      frame.part('part', [along, 1.25, 0.02], [1.3, 2.5, 0.12], style.stone);
      frame.part('part', [along, 1.16, 0.06], [1.02, 2.28, 0.1], pickOne(DOOR_COLORS, random));
      frame.part('pane', [along, 2.02, 0.12], [0.7, 0.42, 1]);
    } else drawWindow(site, { along, up: ground * 0.56, width: columns.windowWidth, height });
  }
}
