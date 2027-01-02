import { DoubleSide, MeshStandardMaterial } from 'three';
import type { BuildingKit } from '../../building-kit/building-kit';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

export interface StandMaterials {
  sheetRoof: MeshStandardMaterial;
  underside: MeshStandardMaterial;
  fascia: MeshStandardMaterial;
  wall: MeshStandardMaterial;
  glazing: MeshStandardMaterial;
  seats: MeshStandardMaterial;
  net: MeshStandardMaterial;
  fence: MeshStandardMaterial;
}

function paintSheet(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 64, 64, '#9aa09f');
  for (let x = 0; x < 64; x += 16) {
    fill(x, 0, 3, 64, '#767d7c');
    fill(x + 3, 0, 3, 64, '#b9bfbd');
  }
  addGrain(context, 10, random);
}

function paintUnderside(fill: Fill): void {
  fill(0, 0, 64, 64, '#4b4c49');
  for (let x = 0; x < 64; x += 8) {
    fill(x, 0, 3, 64, '#353634');
    fill(x + 4, 0, 1, 64, '#5d5e5a');
  }
}

function paintGlazing(fill: Fill): void {
  fill(0, 0, 128, 64, '#c9d3d2');
  fill(0, 0, 128, 26, '#dfe6e4');
  for (let x = 0; x < 128; x += 32) fill(x, 0, 3, 64, '#4a4f4f');
}

function paintSeats(fill: Fill): void {
  fill(0, 0, 128, 64, '#77756f');
  for (let i = 0; i < 4; i++) {
    fill(i * 32 + 3, 8, 26, 44, '#1f7d45');
    fill(i * 32 + 5, 10, 22, 12, '#37a060');
    fill(i * 32 + 3, 48, 26, 6, '#135a30');
  }
}

const line = (
  context: Context,
  [fromX, fromY]: readonly [number, number],
  [toX, toY]: readonly [number, number],
): void => {
  context.moveTo(fromX, fromY);
  context.lineTo(toX, toY);
};

/** Square mesh of a goal net */
function paintNet(context: Context): void {
  context.clearRect(0, 0, 64, 64);
  context.strokeStyle = '#eef0ee';
  context.lineWidth = 2.4;
  for (let i = 0; i <= 64; i += 16) {
    context.beginPath();
    line(context, [i, 0], [i, 64]);
    line(context, [0, i], [64, i]);
    context.stroke();
  }
}

/** Diagonal mesh of a fence */
function paintFence(context: Context): void {
  context.clearRect(0, 0, 64, 64);
  context.strokeStyle = '#5d6a62';
  context.lineWidth = 3;
  for (let i = -64; i <= 64; i += 16) {
    context.beginPath();
    line(context, [i, 0], [i + 64, 64]);
    line(context, [i + 64, 0], [i, 64]);
    context.stroke();
  }
}

const createMesh = (paint: (context: Context) => void): MeshStandardMaterial =>
  new MeshStandardMaterial({
    map: paintTexture(64, 64, (context) => {
      paint(context);
    }),
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });

/** Painted in this order, the order of the random numbers must not change */
export function createStandMaterials(kit: BuildingKit, random: Random): StandMaterials {
  const sheetRoof = createSurface(
    paintTexture(64, 64, (context, fill) => {
      paintSheet(context, fill, random);
    }),
  );
  const underside = createSurface(
    paintTexture(64, 64, (_context, fill) => {
      paintUnderside(fill);
    }),
  );
  const fascia = createSurface(null, 0xe7e9e8);
  const wall = createSurface(kit.plasters.get(16), 0xb9b7b0);
  const glazing = createSurface(
    paintTexture(128, 64, (_context, fill) => {
      paintGlazing(fill);
    }),
  );
  const seats = createSurface(
    paintTexture(128, 64, (_context, fill) => {
      paintSeats(fill);
    }),
  );
  return {
    sheetRoof,
    underside,
    fascia,
    wall,
    glazing,
    seats,
    net: createMesh(paintNet),
    fence: createMesh(paintFence),
  };
}
