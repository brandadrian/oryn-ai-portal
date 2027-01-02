import type { MeshStandardMaterial } from 'three';
import { paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

/** Pictures of one kind of vehicle; slope is how far the cab leans back */
export interface Stock {
  slope?: number;
  side: MeshStandardMaterial;
  nose: MeshStandardMaterial;
  roof: MeshStandardMaterial;
}

export type StockKind = 'intercity' | 'copper' | 'regional' | 'mountain' | 'bus';

function paintCarWindows(context: Context, fill: Fill): void {
  for (let i = 0; i < 13; i++) {
    const gradient = context.createLinearGradient(0, 26, 0, 74);
    gradient.addColorStop(0, '#71838f');
    gradient.addColorStop(0.5, '#2b363d');
    gradient.addColorStop(1, '#1c2429');
    fill(18 + i * 77, 30, 70, 40, gradient);
  }
}

/** Side of a rail car with windows and doors */
function createCarSide([body, band, stripe, door]: [string, string, string, string]): MeshStandardMaterial {
  const material = createSurface(
    paintTexture(1024, 128, (context, fill) => {
      fill(0, 0, 1024, 128, body);
      fill(0, 104, 1024, 24, '#4a4d50');
      fill(0, 26, 1024, 48, band);
      if (stripe) fill(0, 12, 1024, 8, stripe);
      paintCarWindows(context, fill);
      for (const x of [170, 760]) {
        fill(x, 16, 88, 92, '#3a3d40');
        fill(x + 3, 18, 40, 88, door);
        fill(x + 45, 18, 40, 88, door);
        fill(x + 10, 28, 26, 46, '#26313a');
        fill(x + 52, 28, 26, 46, '#26313a');
      }
    }),
  );
  material.roughness = 0.4;
  return material;
}

/** Front of a cab with the window and the lamps */
const createCarNose = (body: string, low: string): MeshStandardMaterial =>
  createSurface(
    paintTexture(128, 128, (context, fill) => {
      fill(0, 0, 128, 128, body);
      context.fillStyle = '#161c21';
      context.beginPath();
      context.moveTo(14, 14);
      context.lineTo(114, 14);
      context.lineTo(108, 84);
      context.quadraticCurveTo(64, 96, 20, 84);
      context.fill();
      fill(30, 18, 68, 9, '#ffb648');
      fill(0, 112, 128, 16, low);
      for (const x of [16, 94]) fill(x, 94, 18, 9, '#fff6dc');
      fill(60, 4, 8, 6, '#fff6dc');
    }),
  );

function paintBusWindows(context: Context, fill: Fill): void {
  for (let i = 0; i < 10; i++) {
    const gradient = context.createLinearGradient(0, 18, 0, 70);
    gradient.addColorStop(0, '#66767f');
    gradient.addColorStop(1, '#1f282d');
    fill(8 + i * 102, 20, 92, 48, gradient);
  }
}

/** Side of an articulated trolleybus */
const createBusSide = (): MeshStandardMaterial =>
  createSurface(
    paintTexture(1024, 128, (context, fill) => {
      fill(0, 0, 1024, 128, '#f0f0ee');
      fill(0, 0, 1024, 14, '#c8202a');
      fill(0, 16, 1024, 56, '#171c20');
      fill(0, 104, 1024, 24, '#c8202a');
      paintBusWindows(context, fill);
      for (const x of [120, 520, 830]) {
        fill(x, 16, 84, 102, '#20262a');
        fill(x + 4, 20, 36, 94, '#55656d');
        fill(x + 44, 20, 36, 94, '#55656d');
      }
      context.fillStyle = '#1a1c1e';
      for (const x of [290, 740]) {
        context.beginPath();
        context.arc(x, 122, 34, Math.PI, 0);
        context.fill();
      }
    }),
  );

/** Trains of the SBB, the Südostbahn and the Appenzeller Bahnen, and the trolleybus */
export function createRollingStock(): Record<StockKind, Stock> {
  const intercity: Stock = {
    side: createCarSide(['#f1f1ee', '#23282c', '#c3202a', '#c3202a']),
    nose: createCarNose('#f1f1ee', '#c3202a'),
    roof: createSurface(null, 0x9b9fa2),
  };
  const copper: Stock = {
    slope: 1,
    side: createCarSide(['#b8743a', '#1b1e21', '#d63a26', '#c9cccb']),
    nose: createCarNose('#b8743a', '#d63a26'),
    roof: createSurface(null, 0xa86c3c),
  };
  const regional: Stock = {
    slope: 1,
    side: createCarSide(['#f1f1ee', '#1b1e21', '', '#a070b8']),
    nose: createCarNose('#f1f1ee', '#2a2e31'),
    roof: createSurface(null, 0xa9adb0),
  };
  const mountain: Stock = {
    slope: 0.7,
    side: createCarSide(['#dc3a2e', '#1f2327', '#f2c61f', '#e4e6e4']),
    nose: createCarNose('#dc3a2e', '#15181a'),
    roof: createSurface(null, 0xb3b6b8),
  };
  const bus: Stock = {
    slope: 0.35,
    nose: createCarNose('#f0f0ee', '#c8202a'),
    roof: createSurface(null, 0xe4e5e3),
    side: createBusSide(),
  };
  return { intercity, copper, regional, mountain, bus };
}
