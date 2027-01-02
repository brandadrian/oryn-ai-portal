import { DoubleSide, MeshStandardMaterial } from 'three';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import type { SouthKit } from './south-kit';

type Paint = (context: Context, fill: Fill, random: Random) => void;

function paintGoldBrick(context: Context, fill: Fill, random: Random): void {
  const tones = [
    [226, 168, 98],
    [219, 155, 84],
    [231, 178, 110],
    [208, 142, 76],
  ];
  fill(0, 0, 256, 256, '#a3937c');
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 5; x++) {
      const tone = tones[Math.floor(random() * 4)] ?? [];
      const color = `rgb(${tone.map((value) => (value + random() * 10 - 5) | 0).join(',')})`;
      fill(x * 64 + (y % 2) * 32 + 1, y * 16 + 1, 62, 14, color);
    }
  addGrain(context, 12, random);
}

function paintPly(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 128, 128, '#c9a067');
  for (let i = 0; i < 40; i++)
    fill(random() * 128, 0, 1 + random() * 2, 128, random() < 0.5 ? '#a87f4a33' : '#e0bd8433');
  addGrain(context, 12, random);
}

function paintShingle(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#9fa09c');
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 17; x++) {
      const grey = (232 + random() * 20) | 0;
      fill(x * 16 + (y % 2) * 8 + 0.8, y * 16, 14.6, 14.4, `rgb(${grey},${grey},${grey - 3})`);
    }
  addGrain(context, 8, random);
}

function paintSetts(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#77736b');
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 13; x++) {
      const grey = (142 + random() * 40) | 0;
      fill(x * 21.3 + (y % 2) * 9 + 1, y * 16 + 1, 19, 14, `rgb(${grey},${grey - 2},${grey - 8})`);
    }
  addGrain(context, 18, random);
}

function paintClinker(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#6b5750');
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 5; x++) {
      const tone = (random() * 26) | 0;
      fill(
        x * 64 + ((y * 23) % 64) + 1,
        y * 16 + 1,
        62.5,
        14.4,
        `rgb(${146 + tone},${114 + tone},${104 + tone})`,
      );
    }
  addGrain(context, 16, random);
}

function paintConcrete(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#b9b4a9');
  for (let i = 0; i < 50; i++)
    fill(
      random() * 256,
      random() * 256,
      3 + random() * 40,
      2 + random() * 30,
      random() < 0.5 ? '#8d887c30' : '#d3cfc430',
    );
  for (const x of [0, 128]) fill(x, 0, 2, 256, '#77736877');
  addGrain(context, 22, random);
}

function paintQuarry(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#5d5a4e');
  for (let y = 0; y < 9; y++)
    for (let x = -20; x < 256;) {
      const width = 34 + random() * 46;
      const grey = (124 + random() * 46) | 0;
      fill(x, y * 28.4 + 1.5, width - 2.5, 25.5, `rgb(${grey},${grey - 4},${grey - 16})`);
      x += width;
    }
  for (let i = 0; i < 30; i++)
    fill(random() * 256, random() * 256, 10 + random() * 30, 6 + random() * 16, '#5f7a3c44');
  addGrain(context, 30, random);
}

function paintWater(_context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 128, 128, '#c9d0c4');
  for (let i = 0; i < 46; i++)
    fill(
      random() * 128,
      random() * 128,
      1 + random() * 3,
      10 + random() * 34,
      random() < 0.6 ? '#ffffff66' : '#6f7c6a55',
    );
}

function paintFoam(context: Context, fill: Fill, random: Random): void {
  context.clearRect(0, 0, 128, 256);
  for (let i = 0; i < 170; i++) {
    const x = 64 + (random() + random() + random() - 1.5) * 72;
    const y = random() * 256;
    const width = 1.5 + random() * 6;
    const height = 40 + random() * 130;
    fill(x, y, width, height, `rgba(${(235 + random() * 20) | 0},245,250,${0.35 + random() * 0.5})`);
  }
  for (let i = 0; i < 40; i++) fill(20 + random() * 88, random() * 256, 2, 30 + random() * 60, '#9fb4bd66');
}

const texture = (random: Random, size: number, paint: Paint, height = size) =>
  paintTexture(size, height, (context, fill) => {
    paint(context, fill, random);
  });

/** Surfaces of the hall, the square and the gorge. The order of painting must not change. */
export function createHallMaterials({ kit, random }: PlaceTools, south: SouthKit) {
  const surface = (size: number, paint: Paint): MeshStandardMaterial =>
    createSurface(texture(random, size, paint));
  return {
    goldBrick: surface(256, paintGoldBrick),
    slateRoof: createSurface(south.flatTiles, 0x85807a),
    soffit: createSurface(south.boards, 0xc9bfa6),
    ply: surface(128, paintPly),
    whiteShingle: surface(256, paintShingle),
    plasterWhite: createSurface(kit.plasters.get(14), 0xd9d8d2),
    setts: surface(256, paintSetts),
    clinker: surface(256, paintClinker),
    concrete: surface(256, paintConcrete),
    quarry: surface(256, paintQuarry),
    brook: new MeshStandardMaterial({
      color: 0x7f8a7c,
      roughness: 0.2,
      side: DoubleSide,
      map: texture(random, 128, paintWater),
    }),
    foam: new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
      emissive: 0x7c858c,
      map: texture(random, 128, paintFoam, 256),
    }),
  };
}
export type HallMaterials = ReturnType<typeof createHallMaterials>;

/** Painted after the surfaces of the hall */
export function createCarMaterials({ random }: PlaceTools, south: SouthKit, side: string, roof: string) {
  return {
    red: createSurface(null, 0xe23c1e),
    glass: new MeshStandardMaterial({
      color: 0x18222a,
      roughness: 0.1,
      transparent: true,
      opacity: 0.62,
      side: DoubleSide,
      depthWrite: false,
    }),
    roof: createSurface(
      paintTexture(128, 32, (context, fill) => {
        fill(0, 0, 128, 32, '#6d7377');
        for (let x = 0; x < 128; x += 32) fill(x, 0, 2, 32, '#4b5054');
        addGrain(context, 6, random);
      }),
    ),
    text: south.clearLabel(side, '#33201c', { style: 'normal', size: 0.9 }),
    roofText: south.clearLabel(roof, '#f2f2ef', { style: 'bold', size: 0.9 }),
  };
}
export type CarMaterials = ReturnType<typeof createCarMaterials>;

/** The falling water runs */
export function animateWater({ foam, brook }: HallMaterials): void {
  const run = (): void => {
    const seconds = performance.now() / 1000;
    if (foam.map) foam.map.offset.y = (seconds * 0.85) % 1;
    if (brook.map) brook.map.offset.y = (seconds * 0.16) % 1;
  };
  // The types of Three.js do not list this hook of materials
  Object.assign(foam, { onBeforeRender: run });
}
