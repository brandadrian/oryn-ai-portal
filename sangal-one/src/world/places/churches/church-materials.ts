import { FrontSide, type MeshStandardMaterial } from 'three';
import type { Random } from '../../../shared/random';
import type { BuildingKit } from '../../building-kit/building-kit';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createPlaceSurface } from '../place-kit/place-surface';

export interface ChurchMaterials {
  diamondTiles: MeshStandardMaterial;
  tiles: MeshStandardMaterial;
  slate: MeshStandardMaterial;
  copper: MeshStandardMaterial;
  brick: MeshStandardMaterial;
  ashlar: MeshStandardMaterial;
  redClock: MeshStandardMaterial;
  blueClock: MeshStandardMaterial;
  whiteClock: MeshStandardMaterial;
  rose: MeshStandardMaterial;
}

const DIAMOND_COLORS = ['#7c3a28', '#c9a23c', '#3f6240', '#5b2c22'];
const BRICK_COLORS = ['#b5532f', '#a9482a', '#bd5e38', '#98402a', '#b04e2c'];

/** Glazed tiles with a diamond pattern as on St. Leonhard */
function paintDiamonds(context: Context, fill: Fill, random: Random): void {
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const down = Math.abs(((x + y) % 16) - 8);
      const up = Math.abs(((x - y + 64) % 16) - 8);
      const kind = down === 0 || up === 0 ? 1 : down === 1 || up === 1 ? 3 : down + up < 7 ? 2 : 0;
      fill(x * 8, y * 8, 8, 8, DIAMOND_COLORS[kind] ?? '');
      fill(x * 8, y * 8, 8, 1.5, '#2a1a1466');
    }
  addGrain(context, 16, random);
}

function paintTiles(fill: Fill, random: Random): void {
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const grey = (205 + random() * 50) | 0;
      fill(x * 8 + (y % 2) * 4, y * 8, 8, 8, `rgb(${grey},${grey},${grey})`);
      fill(x * 8 + (y % 2) * 4, y * 8, 1, 8, '#00000022');
      fill(0, y * 8, 128, 1.6, '#00000055');
    }
}

function paintSlate(fill: Fill, random: Random): void {
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 12; x++) {
      const grey = (170 + random() * 60) | 0;
      fill(x * 12 + (y % 2) * 6, y * 8, 11.4, 8, `rgb(${grey},${grey},${grey + 6})`);
      fill(0, y * 8, 128, 1.3, '#22262a88');
    }
}

function paintCopper(fill: Fill, random: Random): void {
  fill(0, 0, 64, 64, '#eef2ee');
  for (let i = 0; i < 40; i++)
    fill(random() * 64, random() * 64, 1 + random() * 3, 6 + random() * 18, '#5a6a6030');
  fill(0, 0, 3, 64, '#6d7a72');
}

/** Bricks in cross bond */
function paintBricks(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#c9b7a2');
  for (let y = 0; y < 32; y++)
    for (let x = -1; x < (y % 2 ? 17 : 9); x++) {
      const width = y % 2 ? 16 : 32;
      const color = BRICK_COLORS[Math.floor(random() * 5)] ?? '';
      fill(x * width + (y % 4 > 1 ? 8 : 0), y * 8, width - 1.4, 6.9, color);
    }
  addGrain(context, 16, random);
}

const circle = (context: Context, radius: number, color: string): void => {
  context.fillStyle = color;
  context.beginPath();
  context.arc(0, 0, radius, 0, 7);
  context.fill();
};

function paintClock(
  context: Context,
  fill: Fill,
  [face, ring, marks]: readonly [string, string, string],
): void {
  context.translate(128, 128);
  circle(context, 127, marks);
  circle(context, 121, ring);
  circle(context, 82, face);
  for (let i = 0; i < 12; i++) {
    context.rotate(Math.PI / 6);
    fill(-5, -116, 10, 28, marks);
  }
  context.rotate(1.9);
  fill(-5, -88, 10, 100, marks);
  context.rotate(2.4);
  fill(-7, -60, 14, 70, marks);
  circle(context, 9, marks);
}

function paintRose(context: Context): void {
  context.translate(128, 128);
  circle(context, 127, '#c9c3b2');
  circle(context, 106, '#27405e');
  context.strokeStyle = '#c9c3b2';
  context.lineWidth = 7;
  for (let i = 0; i < 8; i++) {
    context.rotate(Math.PI / 4);
    context.beginPath();
    context.moveTo(0, -30);
    context.lineTo(0, -106);
    context.stroke();
    context.beginPath();
    context.arc(0, -74, 24, 0, 7);
    context.stroke();
  }
  context.beginPath();
  context.arc(0, 0, 30, 0, 7);
  context.stroke();
}

/** Painted in this order, the order of the random numbers must not change */
export function createChurchMaterials(kit: BuildingKit, random: Random): ChurchMaterials {
  const surface = createPlaceSurface;
  const shiny = { roughness: 0.6 };
  const diamondTiles = surface(
    paintTexture(256, 256, (context, fill) => {
      paintDiamonds(context, fill, random);
    }),
  );
  const tiles = surface(
    paintTexture(128, 128, (_context, fill) => {
      paintTiles(fill, random);
    }),
  );
  const slate = surface(
    paintTexture(128, 128, (_context, fill) => {
      paintSlate(fill, random);
    }),
    shiny,
  );
  const copper = surface(
    paintTexture(64, 64, (_context, fill) => {
      paintCopper(fill, random);
    }),
    shiny,
  );
  const brick = surface(
    paintTexture(256, 256, (context, fill) => {
      paintBricks(context, fill, random);
    }),
  );
  const ashlar = surface(kit.plasters.get(16, true));
  const clock = (colors: readonly [string, string, string]): MeshStandardMaterial =>
    surface(
      paintTexture(256, 256, (context, fill) => {
        paintClock(context, fill, colors);
      }),
      {
        alphaTest: 0.5,
        side: FrontSide,
      },
    );
  return {
    diamondTiles,
    tiles,
    slate,
    copper,
    brick,
    ashlar,
    redClock: clock(['#d9c8a4', '#8b2f24', '#e8c860']),
    blueClock: clock(['#e6e2d4', '#6f93b8', '#26303a']),
    whiteClock: clock(['#ece8da', '#ece8da', '#26282a']),
    rose: surface(
      paintTexture(256, 256, (context) => {
        paintRose(context);
      }),
      { alphaTest: 0.5 },
    ),
  };
}
