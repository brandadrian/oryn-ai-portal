import { CylinderGeometry, type BufferGeometry, type Material } from 'three';
import type { CafeTableContent, OldTownFurnitureContent } from '../../../content/schemas/old-town-furniture';
import type { CityBatch } from '../../building-kit/city-batch';
import { colorNumber } from '../../building-kit/wall-frame';
import { paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { drawCardStand, drawClothesRack, drawStreetBoard } from './shop-goods';
import { drawCafeTable, drawFountain, type CafeTable, type FurnitureTools } from './street-furniture';
import { drawHangingLamp, drawStreetLamp } from './street-lamps';
import { createPartDrawer } from './turned-box';

const CABLE_COLOR = 0x242421;
const BANNER_PX = { width: 768, height: 128 };

export function drawBanner(batch: CityBatch, banner: OldTownFurnitureContent['banner']): void {
  const { width, height } = BANNER_PX;
  const cloth = createSurface(
    paintTexture(width, height, (context, fill) => {
      fill(0, 0, width, height, banner.color);
      context.fillStyle = banner.textColor;
      context.font = '56px Georgia';
      context.textAlign = 'center';
      context.fillText(banner.text, width / 2, 88);
    }),
  );
  const { from, to, bottom, top, cable } = banner;
  batch.quad(cloth, [
    [from[0], bottom, from[1]],
    [to[0], bottom, to[1]],
    [to[0], top, to[1]],
    [from[0], top, from[1]],
  ]);
  const [x, z, turn] = cable.at;
  batch.box([x, cable.height, z], [cable.length, 0.04, 0.04], CABLE_COLOR, turn);
}

const SIDES = 8;
const PAVILION = { radius: 6.94, side: 5.65, turn: 0.08 };

/** Round glass pavilion with a flat roof. */
export function drawPavilion(batch: CityBatch, glass: Material, [x, z]: readonly [number, number]): void {
  const half = PAVILION.side / 2;
  for (let side = 0; side < SIDES; side++) {
    const turn = (side * Math.PI) / 4 + PAVILION.turn;
    const [sine, cosine] = [Math.sin(turn), Math.cos(turn)];
    const [middleX, middleZ] = [x + PAVILION.radius * sine, z + PAVILION.radius * cosine];
    const at = (along: number, up: number, out: number): [number, number, number] => [
      middleX + along * cosine + out * sine,
      up,
      middleZ - along * sine + out * cosine,
    ];
    batch.quad(
      glass,
      [at(-half, 0.13, 0.19), at(half, 0.13, 0.19), at(half, 2.76, 0.19), at(-half, 2.76, 0.19)],
      1.6,
    );
    const part = createPartDrawer(batch, [middleX, middleZ, turn]);
    part([0, 2.94, 0], [5.67, 0.48, 0.18], 0x365157);
    part([-0.49 * PAVILION.side, 1.55, 0.26], [0.15, 3.1, 0.15], 0x444a49);
  }
  const roof = (up: number, [width, height]: readonly [number, number], color: number, topRadius: number) => {
    batch.box(
      [x, up, z],
      [width, height, width],
      color,
      PAVILION.turn,
      new CylinderGeometry(topRadius, 0.5, 1, SIDES),
    );
  };
  roof(3.28, [16.6, 0.19], 0x344042, 0.5);
  roof(3.68, [11.4, 0.59], 0x626969, 0.41);
}

export const readCafeTable = ({ at, umbrella, isDark }: CafeTableContent): CafeTable => ({
  at,
  umbrella: umbrella === undefined ? undefined : colorNumber(umbrella),
  isDark,
});

export function drawShoppingStreet(
  batch: CityBatch,
  tools: FurnitureTools,
  umbrella: BufferGeometry,
  street: OldTownFurnitureContent['shoppingStreet'],
): void {
  for (const table of street.cafeTables) drawCafeTable(batch, tools, umbrella, readCafeTable(table));
  for (const place of street.clothesRacks) drawClothesRack(batch, tools, place);
  for (const place of street.cardStands) drawCardStand(batch, tools, place);
  for (const { at, color } of street.boards) drawStreetBoard(batch, tools, at, colorNumber(color));
}

type Places = readonly (readonly [x: number, z: number])[];
/** Lamps and fountains as they were measured */
export interface MeasuredFurniture {
  lights: Places;
  hanging: Places;
  fountains: Places;
}
const SMALL_FOUNTAIN = { scale: 0.42, radius: 1.3 };

export function drawMeasuredFurniture(
  batch: CityBatch,
  tools: FurnitureTools,
  basin: BufferGeometry,
  { lights, hanging, fountains }: MeasuredFurniture,
  options: { isHouse: (x: number, z: number) => boolean; large: OldTownFurnitureContent['fountains'] },
): void {
  for (const place of lights) drawStreetLamp(batch, tools, place);
  for (const place of hanging) drawHangingLamp(batch, tools, place, options.isHouse);
  for (const [x, z] of fountains) {
    const isLarge = options.large.some(({ at, clearance }) => Math.hypot(x - at[0], z - at[1]) <= clearance);
    if (isLarge) continue;
    drawFountain(batch, basin, [x, z], SMALL_FOUNTAIN.scale);
    tools.addObstacle({ x, z }, SMALL_FOUNTAIN.radius);
  }
}
