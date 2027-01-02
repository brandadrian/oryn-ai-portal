import type { MeshStandardMaterial } from 'three';
import { createRandomFor } from '../../../../shared/random';
import type { PlaceTools } from '../../../building-kit/place-tools';
import { addGrain, paintTexture } from '../../../rendering/canvas-texture';
import { createSurface } from '../../../rendering/materials';

export interface TrackMaterials {
  track: MeshStandardMaterial;
  slabs: MeshStandardMaterial;
  yellow: MeshStandardMaterial;
}

/** Lies on the ground and is drawn over it */
function onGround(material: MeshStandardMaterial, offset: number): MeshStandardMaterial {
  material.userData = { ground: true };
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = offset;
  return material;
}

export function createTrackMaterials({ random }: PlaceTools): TrackMaterials {
  const track = onGround(
    createSurface(
      paintTexture(256, 64, (context, fill) => {
        fill(0, 0, 256, 64, '#63625e');
        addGrain(context, 26, random);
        for (const x of [44, 202]) {
          fill(x - 7, 0, 24, 64, '#4b4a47');
          fill(x, 0, 10, 64, '#b9bcbd');
          fill(x + 2, 0, 4, 64, '#dfe2e2');
          fill(x + 10, 0, 5, 64, '#1f1f1f');
        }
      }),
    ),
    -6,
  );
  const slabs = onGround(
    createSurface(
      paintTexture(512, 512, (context, fill) => {
        fill(0, 0, 512, 512, '#8f8c86');
        for (let y = 0; y < 8; y++)
          for (let x = -1; x < 5; x++) {
            const own = createRandomFor(y * 9 + x + 50);
            const light = 164 + own() * 20;
            const color = `rgb(${light | 0},${(light - 4) | 0},${(light - 11) | 0})`;
            fill(x * 128 + (y % 2) * 64 + 1, y * 64 + 1, 126, 62, color);
          }
        addGrain(context, 20, random);
      }),
    ),
    -5,
  );
  const yellow = onGround(createSurface(null, 0xd6a92c), -7);
  return { track, slabs, yellow };
}
