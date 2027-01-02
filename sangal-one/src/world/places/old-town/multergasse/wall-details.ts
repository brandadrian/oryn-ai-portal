import type { MultergasseContent } from '../../../../content/schemas/multergasse';
import type { WallFrame } from '../../../building-kit/wall-frame';
import { drawWallPicture } from '../../../building-kit/picture-area';
import { mainWall, METAL, type MultergasseSite } from './site';

type Content<Name extends keyof MultergasseContent> = MultergasseContent[Name] extends readonly (infer Item)[]
  ? Item
  : never;

// The floors follow the same rule as the facades of the building kit
const GROUND_FLOOR_SHARE = 0.36;
const GROUND_FLOOR_MAX_M = 3.5;
const FLOOR_M = 3.15;
const TOP_MARGIN_M = 0.35;

export function drawFront(site: MultergasseSite, front: Content<'fronts'>): void {
  const walls = site.walls.get(front.houseId);
  if (!walls) {
    console.warn('No street wall for house ' + front.houseId);
    return;
  }
  const side = front.sideShop ? { ...front, shops: [front.sideShop] } : front;
  walls.forEach((frame, index) => {
    site.tools.shopFronts.draw(frame, index ? side : front, site.sheet, !index || !!front.sideShop);
  });
}

function floorLevel(frame: WallFrame, floor: number): { bottom: number; height: number; count: number } {
  const groundFloor = Math.min(GROUND_FLOOR_MAX_M, frame.height * GROUND_FLOOR_SHARE);
  const count = Math.max(1, Math.round((frame.height - groundFloor) / FLOOR_M));
  const floorHeight = (frame.height - groundFloor - TOP_MARGIN_M) / count;
  return { bottom: groundFloor + 0.15 + floor * floorHeight, height: floorHeight, count };
}

/** A curved stone slab on a bracket with a wrought iron railing */
export function drawBalcony(
  site: MultergasseSite,
  { houseId, along, floor, width }: Content<'balconies'>,
): void {
  const frame = mainWall(site, houseId);
  const { bottom } = floorLevel(frame, floor);
  const slabY = bottom + 0.42;
  const segments = 7;
  const reach = 0.95;
  frame.block([along, slabY - 0.16, 0.5], [width * 0.5, 0.22, 0.5], 0xa9a69c);
  const edge = Array.from({ length: segments + 1 }, (_, index): [number, number] => {
    const turn = (index / segments - 0.5) * Math.PI;
    return [along + (Math.sin(turn) * width) / 2, 0.3 + Math.cos(turn) * (reach - 0.3)];
  });
  for (let index = 0; index < segments; index++) {
    const [start, startOut] = edge[index] ?? [0, 0];
    const [end, endOut] = edge[index + 1] ?? [0, 0];
    drawBalconySegment(site, frame, [start, startOut, end, endOut], slabY);
  }
}

function drawBalconySegment(
  { batch }: MultergasseSite,
  frame: WallFrame,
  [start, startOut, end, endOut]: readonly [number, number, number, number],
  slabY: number,
): void {
  const centre = (start + end) / 2;
  const depth = (startOut + endOut) / 2;
  const length = Math.hypot(end - start, endOut - startOut);
  const [x, y, z] = frame.at(centre, slabY, depth);
  const rotation = frame.turn - Math.atan2(endOut - startOut, end - start);
  frame.block([centre, slabY, depth], [Math.abs(end - start) + 0.02, 0.12, depth], 0xb7b4aa);
  for (const railY of [0.2, 0.95])
    batch.part('part', [x, y + railY, z], [length + 0.03, 0.04, 0.04], [rotation, 0], METAL);
  for (const post of [-0.33, 0, 0.33])
    batch.part(
      'trim',
      [x + post * length * Math.cos(rotation), y + 0.55, z - post * length * Math.sin(rotation)],
      [0.03, 0.8, 0.03],
      [rotation, 0],
      METAL,
    );
  batch.part('trim', [x, y + 0.58, z], [length * 0.5, 0.3, 0.02], [rotation, 0], METAL);
}

/** Upright fields of visible brick between the windows */
export function drawBrick(site: MultergasseSite, { houseId, color, columns }: Content<'brickPanels'>): void {
  const frame = mainWall(site, houseId);
  const { bottom, height, count } = floorLevel(frame, 1);
  for (let column = 0; column <= columns; column++) {
    const along = (column / columns - 0.5) * (frame.length - 0.9);
    for (let floor = 1; floor < count; floor++) {
      const y = bottom + (floor - 0.5) * height;
      frame.block([along, y, 0.045], [0.42, height * 0.8, 0.05], color);
    }
  }
}

export function drawLettering(site: MultergasseSite, lettering: Content<'lettering'>): void {
  const { houseId, text, along, height, width, letterHeight, color, textColor, font } = lettering;
  const frame = mainWall(site, houseId);
  const area = site.sheet.addText({ text, color, textColor, font, width, height: letterHeight });
  frame.block([along, height, 0.5], [width + 0.16, letterHeight + 0.14, 0.3], textColor);
  drawWallPicture(
    frame,
    { material: site.sheet.material, area },
    [along, height, 0.515],
    [width, letterHeight],
  );
}

export function drawStreetPlate(
  site: MultergasseSite,
  { houseId, along, height }: Content<'streetPlates'>,
): void {
  const frame = mainWall(site, houseId);
  const area = site.sheet.addText({
    text: 'Multergasse',
    color: '#1f4a94',
    textColor: '#ffffff',
    font: 'sans',
    width: 1.05,
    height: 0.3,
  });
  frame.block([along, height, 0.28], [1.09, 0.34, 0.03], 0xe9ecf2);
  drawWallPicture(frame, { material: site.sheet.material, area }, [along, height, 0.295], [1.05, 0.3]);
}
