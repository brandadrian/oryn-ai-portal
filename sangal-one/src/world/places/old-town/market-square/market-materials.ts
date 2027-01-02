import type { MeshStandardMaterial } from 'three';
import { createRandomFor } from '../../../../shared/random';
import type { Context, Fill } from '../../../rendering/canvas-texture';
import { addGrain, paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface, createSurface } from '../../../rendering/materials';
import type { PlaceTools } from '../../../building-kit/place-tools';

/** Surfaces of the houses around the market square that other places use too */
export interface MarketMaterials {
  /** Quarry stone of the Karlstor */
  rubble: MeshStandardMaterial;
  slateRoof: MeshStandardMaterial;
  sandstone: MeshStandardMaterial;
  slate: MeshStandardMaterial;
}

function paintStoneRow(context: Context, fill: Fill, random: () => number, y: number): number {
  const height = 13 + random() * 21;
  for (let x = -random() * 40; x < 512;) {
    const width = 18 + random() * 52;
    const light = 92 + random() * 74;
    const kind = random();
    const sag = height * (random() * 0.3);
    const isYellow = kind < 0.25;
    context.fillStyle = `rgb(${(light * (isYellow ? 1.14 : 1)) | 0},${(light * (isYellow ? 1 : 0.98)) | 0},${(light * (isYellow ? 0.78 : 0.9)) | 0})`;
    for (const left of [x, x - 512]) {
      context.beginPath();
      context.moveTo(left + 2, y + 2 + sag * 0.4);
      context.lineTo(left + width * 0.5, y + 1);
      context.lineTo(left + width - 2, y + 3);
      context.lineTo(left + width - 1, y + height - 3 - sag * 0.5);
      context.lineTo(left + width * 0.45, y + height - 1);
      context.lineTo(left + 1, y + height - 2);
      context.fill();
    }
    fill(x + 4, y + 3, width - 9, 2, '#ffffff18');
    x += width;
  }
  return height;
}

export function createMarketMaterials(tools: PlaceTools): MarketMaterials {
  const rubble = createPlacedSurface(
    paintTexture(512, 512, (context, fill) => {
      const random = createRandomFor(4711);
      fill(0, 0, 512, 512, '#6f6a60');
      for (let y = 0; y < 512;) y += paintStoneRow(context, fill, random, y);
      addGrain(context, 26, tools.random);
    }),
    0xf0e6d2,
  );
  const slateRoof = createSurface(tools.surfaces.roof.map, 0x6a6360);
  const sandstone = createPlacedSurface(tools.kit.plasters.get(22, true), 0xdcc69b);
  slateRoof.userData.placed = true;
  const slate = createPlacedSurface(tools.kit.plasters.get(30, false), 0x686b6d);
  return { rubble, slateRoof, sandstone, slate };
}

/** Yellow brick of the Blumenbergplatz */
export function createBrick(tools: PlaceTools): MeshStandardMaterial {
  return createPlacedSurface(
    paintTexture(256, 256, (context, fill) => {
      const random = createRandomFor(611);
      fill(0, 0, 256, 256, '#b9ad94');
      for (let y = 0; y < 32; y++)
        for (let x = -1; x < 11; x++) {
          const kind = random();
          const shade = 0.84 + random() * 0.26;
          fill(
            x * 25.6 + (y % 2) * 12.8 + 1,
            y * 8 + 1,
            23.6,
            6.4,
            kind < 0.12
              ? `rgb(${(190 * shade) | 0},${(112 * shade) | 0},${(66 * shade) | 0})`
              : `rgb(${(214 * shade) | 0},${(168 * shade) | 0},${(104 * shade) | 0})`,
          );
        }
      addGrain(context, 16, tools.random);
    }),
    0xf4ead8,
  );
}

export function createDarkTiles(tools: PlaceTools): MeshStandardMaterial {
  const tiles = createSurface(tools.surfaces.roof.map, 0x9a7566);
  tiles.userData.placed = true;
  return tiles;
}
