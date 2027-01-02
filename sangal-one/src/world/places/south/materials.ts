import type { CanvasTexture, MeshStandardMaterial } from 'three';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

const SIZE_PX = 256;
const BOARD_PX = 16;

/** Surfaces of the south, painted once; also used by the Mühlegg */
export interface SouthMaterials {
  deck: MeshStandardMaterial;
  deckAcross: MeshStandardMaterial;
  tile: MeshStandardMaterial;
  /** Weathered pantiles of the baths of 1899 */
  tileAged: MeshStandardMaterial;
  tileBrown: MeshStandardMaterial;
  tileDark: MeshStandardMaterial;
  tileMoss: MeshStandardMaterial;
  mint: MeshStandardMaterial;
  sage: MeshStandardMaterial;
  cream: MeshStandardMaterial;
  brick: MeshStandardMaterial;
  curtain: MeshStandardMaterial;
  rough: MeshStandardMaterial;
  copper: MeshStandardMaterial;
}

/** Planks in a row, along the picture when `isTurned` */
function paintPlanks(random: Random, isTurned: boolean): CanvasTexture {
  return paintTexture(SIZE_PX, SIZE_PX, (context, fill) => {
    fill(0, 0, SIZE_PX, SIZE_PX, '#3c3831');
    for (let i = 0; i < 16; i++) {
      const value = (128 + random() * 52) | 0;
      const start = i * 16 + 1;
      const color = `rgb(${value},${value - 7},${value - 18})`;
      if (isTurned) fill(start, 0, 13.5, 256, color);
      else fill(0, start, 256, 13.5, color);
      for (let step = 0; step < 5; step++) {
        const along = random() * 240;
        const across = random() * 11;
        const knot = '#2b271f33';
        if (isTurned) fill(start + across, along, 1, 20 + random() * 60, knot);
        else fill(along, start + across, 20 + random() * 60, 1, knot);
      }
    }
    addGrain(context, 16, random);
  });
}

/** White boards with joints and green stains at the foot; also used by the Mühlegg */
export const paintBoards = (random: Random): CanvasTexture =>
  paintTexture(SIZE_PX, SIZE_PX, (context, fill) => {
    fill(0, 0, 256, 256, '#dedede');
    for (let i = 0; i < 16; i++) {
      const value = (206 + random() * 34) | 0;
      fill(i * BOARD_PX, 0, 16, 256, `rgb(${value},${value},${value})`);
      fill(i * BOARD_PX, 0, 1.6, 256, '#00000066');
      fill(i * BOARD_PX + 1.6, 0, 1.4, 256, '#ffffff66');
      if (random() < 0.6)
        fill(i * BOARD_PX + 4 + random() * 8, random() * 200, 1, 20 + random() * 50, '#0000001c');
    }
    for (let i = 0; i < 12; i++) {
      const stain = context.createLinearGradient(0, 256, 0, 180);
      stain.addColorStop(0, '#4d554022');
      stain.addColorStop(1, '#4d554000');
      fill(random() * 256, 180, 20 + random() * 40, 76, stain);
    }
    addGrain(context, 12, random);
  });

function paintPantile(context: Context, fill: Fill, [x, y]: readonly [number, number], value: number): void {
  const left = (x * 256) / 12;
  const top = y * 32;
  const round = context.createLinearGradient(left, 0, left + 21.4, 0);
  round.addColorStop(0, '#0006');
  round.addColorStop(0.28, '#fff3');
  round.addColorStop(0.6, '#0000');
  round.addColorStop(1, '#0005');
  fill(left, top, 21.5, 32, `rgb(${value},${value},${value})`);
  fill(left, top, 21.5, 32, round);
  fill(left, top + 27, 21.5, 5, '#0007');
  fill(left, top, 21.5, 2, '#fff2');
}

const paintPantiles = (random: Random): CanvasTexture =>
  paintTexture(SIZE_PX, SIZE_PX, (context, fill) => {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 12; x++) paintPantile(context, fill, [x, y], (168 + random() * 70) | 0);
    for (let i = 0; i < 30; i++)
      fill(random() * 256, random() * 256, 5 + random() * 18, 4 + random() * 12, '#3a33222c');
    addGrain(context, 16, random);
  });

/** Flat roof tiles in offset rows; also used by the Mühlegg */
export const paintFlatTiles = (random: Random): CanvasTexture =>
  paintTexture(SIZE_PX, SIZE_PX, (context, fill) => {
    for (let y = 0; y < 16; y++)
      for (let x = -1; x < 17; x++) {
        const value = (150 + random() * 84) | 0;
        const left = x * 16 + (y % 2) * 8;
        const top = y * 16;
        fill(left, top, 15.2, 16, `rgb(${value},${(value - 4 - random() * 10) | 0},${(value - 8) | 0})`);
        fill(left, top + 13, 16, 3, '#0008');
        fill(left + 15, top, 1, 16, '#0005');
      }
    for (let i = 0; i < 26; i++)
      fill(
        random() * 256,
        random() * 256,
        3 + random() * 16,
        2 + random() * 5,
        random() < 0.45 ? '#e6e0d255' : '#3c432a44',
      );
    addGrain(context, 18, random);
  });

const BRICKS: readonly (readonly [number, number, number])[] = [
  [178, 82, 50],
  [190, 96, 60],
  [165, 72, 46],
  [150, 66, 44],
  [198, 110, 70],
];

const paintBricks = (random: Random): CanvasTexture =>
  paintTexture(SIZE_PX, SIZE_PX, (context, fill) => {
    fill(0, 0, 256, 256, '#8f8274');
    for (let y = 0; y < 16; y++)
      for (let x = -1; x < 5; x++) {
        const brick = BRICKS[Math.floor(random() * 5)] ?? [0, 0, 0];
        fill(
          x * 64 + (y % 2) * 32 + 1,
          y * 16 + 1,
          61.5,
          13.6,
          `rgb(${brick.map((value) => (value + random() * 16 - 8) | 0).join(',')})`,
        );
      }
    addGrain(context, 22, random);
  });

const paintCurtain = (): CanvasTexture =>
  paintTexture(256, 128, (_context, fill) => {
    for (let i = 0; i < 16; i++) {
      fill(i * 16, 0, 16, 128, i % 2 ? '#e9edf3' : '#4a74b8');
      fill(i * 16 + 10, 0, 6, 128, '#0000001e');
    }
  });

const paintRoughPlaster = (random: Random): CanvasTexture =>
  paintTexture(SIZE_PX, SIZE_PX, (context, fill) => {
    fill(0, 0, 256, 256, '#cfc6bb');
    for (let i = 0; i < 34; i++) {
      const x = random() * 256;
      const y = random() * 256;
      const radius = 20 + random() * 54;
      const spot = context.createRadialGradient(x, y, 0, x, y, radius);
      spot.addColorStop(0, random() < 0.5 ? '#ffffff22' : '#5a4c4012');
      spot.addColorStop(1, '#0000');
      fill(x - radius, y - radius, 2 * radius, 2 * radius, spot);
    }
    for (let i = 0; i < 1500; i++)
      fill(random() * 256, random() * 256, 1.5, 1.5, random() < 0.5 ? '#00000026' : '#ffffff26');
    addGrain(context, 46, random);
  });

const paintCopper = (random: Random): CanvasTexture =>
  paintTexture(128, 128, (context, fill) => {
    fill(0, 0, 128, 128, '#98b5a6');
    for (let i = 0; i < 40; i++)
      fill(
        random() * 128,
        random() * 128,
        2 + random() * 10,
        10 + random() * 40,
        random() < 0.5 ? '#c3ddcf44' : '#3f6a5a33',
      );
    for (const x of [0, 64]) {
      fill(x, 0, 2.5, 128, '#4f7565');
      fill(x + 2.5, 0, 1.5, 128, '#c5dccf');
    }
    fill(0, 64, 128, 1.4, '#56796a88');
    addGrain(context, 14, random);
  });

/** Paints all surfaces in the order of the former script, so that the shared random numbers stay the same */
export function createSouthMaterials(random: Random): [SouthMaterials, CanvasTexture, CanvasTexture] {
  const boards = paintBoards(random);
  const pantiles = paintPantiles(random);
  const flatTiles = paintFlatTiles(random);
  const materials: SouthMaterials = {
    deck: createSurface(paintPlanks(random, true)),
    deckAcross: createSurface(paintPlanks(random, true)),
    tile: createSurface(pantiles, 0xd98a5e),
    tileAged: createSurface(pantiles, 0xa67a64),
    tileBrown: createSurface(flatTiles, 0x9a7360),
    tileDark: createSurface(flatTiles, 0x6a5449),
    tileMoss: createSurface(flatTiles, 0x77744f),
    mint: createSurface(boards, 0xbbd6a6),
    sage: createSurface(boards, 0xb3cdb4),
    cream: createSurface(boards, 0xefe7d0),
    brick: createSurface(paintBricks(random)),
    curtain: createSurface(paintCurtain()),
    rough: createSurface(paintRoughPlaster(random), 0xd6cabf),
    copper: createSurface(paintCopper(random)),
  };
  return [materials, boards, flatTiles];
}
