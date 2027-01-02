import type { Texture } from 'three';
import type { TibitsContent } from '../../../content/schemas/tibits';
import { createRandomFor, type Random } from '../../../shared/random';
import { colorNumber } from '../../building-kit/wall-frame';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import { createLettering } from '../lettering';
import type { TibitsColors, TibitsMaterials } from './house-drawing';

const STONE_PX = 512;
/** The picture shows four metres of wall */
const COURSES = 8;
const STONES_PER_COURSE = 4;
const TILES_PX = 256;
const TILE_ROWS = 14;
const GLASS_PX = 256;
const LETTERS_PX = { front: 2048, entrance: 512 };

/** Sawn sandstone: fine joints, every stone a little different, darker where the rain runs */
const paintSandstone = (random: Random): Texture =>
  paintTexture(STONE_PX, STONE_PX, (context, fill) => {
    const [width, height] = [STONE_PX / STONES_PER_COURSE, STONE_PX / COURSES];
    for (let row = 0; row < COURSES; row++) {
      const shift = (row % 2) * (width / 2);
      for (let column = 0; column <= STONES_PER_COURSE; column++) {
        // The cut stone at the left edge goes on at the right edge
        const tone = 232 + Math.round(((column % STONES_PER_COURSE) * 37 + row * 53) % 15);
        const left = column * width - shift;
        fill(left, row * height, width, height, `rgb(${tone},${tone - 3},${tone - 10})`);
        fill(left, row * height, 1.5, height, '#7d725f70');
      }
      fill(0, row * height, STONE_PX, 1.5, '#7d725f80');
    }
    for (let streak = 0; streak < 60; streak++)
      fill(random() * STONE_PX, 0, 2 + random() * 14, STONE_PX, '#6b604e0a');
    addGrain(context, 20, random);
  });

/** Small plain tiles, laid with half an offset */
const paintTiles = (random: Random): Texture =>
  paintTexture(TILES_PX, TILES_PX, (context, fill) => {
    fill(0, 0, TILES_PX, TILES_PX, '#8b8580');
    const size = TILES_PX / TILE_ROWS;
    for (let row = 0; row < TILE_ROWS; row++)
      for (let column = -1; column < TILE_ROWS; column++) {
        const tone = 190 + Math.round(random() * 60);
        fill(
          (column + (row % 2) / 2) * size,
          row * size,
          size - 1,
          size - 2,
          `rgb(${tone},${tone - 4},${tone - 8})`,
        );
      }
    addGrain(context, 24, random);
  });

function paintLamp(context: Context, x: number, y: number): void {
  const glow = context.createRadialGradient(x, y, 0, x, y, 26);
  glow.addColorStop(0, '#ffe2a6');
  glow.addColorStop(0.2, '#f2b765aa');
  glow.addColorStop(1, '#f2b76500');
  context.fillStyle = glow;
  context.fillRect(x - 26, y - 26, 52, 52);
}

function paintRoom(context: Context, fill: Fill): void {
  const depth = context.createLinearGradient(0, 0, 0, GLASS_PX);
  depth.addColorStop(0, '#39444b');
  depth.addColorStop(0.45, '#2f2b27');
  depth.addColorStop(1, '#4b3a2a');
  fill(0, 0, GLASS_PX, GLASS_PX, depth);
  // Shelf, counter and the backs of the chairs at the window
  fill(0, 150, GLASS_PX, 5, '#6d5438');
  fill(20, 176, 150, 50, '#5d6a70');
  fill(20, 172, 150, 6, '#c9b893');
  for (let chair = 0; chair < 5; chair++) fill(14 + chair * 50, 214, 26, 42, '#7b5a37');
  for (const [x, y] of [
    [48, 96],
    [104, 112],
    [160, 92],
    [214, 108],
  ] as const)
    paintLamp(context, x, y);
}

/** View into the restaurant with the sky on the glass */
const paintHallGlass = (): Texture =>
  paintTexture(GLASS_PX, GLASS_PX, (context, fill) => {
    paintRoom(context, fill);
    const sky = context.createLinearGradient(0, 0, 90, GLASS_PX);
    sky.addColorStop(0, '#b4c8d6b0');
    sky.addColorStop(0.3, '#8ea5b480');
    sky.addColorStop(0.34, '#5f727e30');
    sky.addColorStop(1, '#5f727e10');
    fill(0, 0, GLASS_PX, GLASS_PX, sky);
  });

function createHallGlass(): TibitsMaterials['hallGlass'] {
  const glass = createPlacedSurface(paintHallGlass());
  glass.roughness = 0.2;
  return glass;
}

export const readColors = ({ colors }: TibitsContent): TibitsColors =>
  Object.fromEntries(
    Object.entries(colors).map(([name, color]) => [name, colorNumber(color)]),
  ) as TibitsColors;

/** Pictures of the house, painted once. They have their own random numbers, so the rest of the city stays as it is. */
export function createTibitsMaterials(
  { houseId, lettering }: TibitsContent,
  colors: TibitsColors,
): TibitsMaterials {
  const random = createRandomFor(houseId);
  const metal = createPlacedSurface(null, colors.metal);
  metal.roughness = 0.6;
  return {
    stone: createPlacedSurface(paintSandstone(random), colors.stone),
    relief: createPlacedSurface(null, colors.relief),
    tiles: createPlacedSurface(paintTiles(random), colors.tiles),
    metal,
    awning: createPlacedSurface(null, colors.awning),
    hallGlass: createHallGlass(),
    frontLetters: createLettering(lettering.front, LETTERS_PX.front),
    towerLetters: createLettering(lettering.tower, LETTERS_PX.front),
    entranceLetters: createLettering(lettering.entrance, LETTERS_PX.entrance),
  };
}
