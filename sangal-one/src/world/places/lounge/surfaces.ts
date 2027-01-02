import { DoubleSide, MeshStandardMaterial, type Texture } from 'three';
import { createRandomFor, type Random } from '../../../shared/random';
import type { BuildingKit } from '../../building-kit/building-kit';
import { addGrain, paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

const RED = 0xc8302b;
/** Own sequence, so that the shared random numbers keep their order */
const BRICK_SEED = 8;

/** Rubber: fine grain, colour per corner; two layers against flicker on the ground */
function createRubber(
  random: Random,
  [lift, color, roughness = 46]: [number, number, number?],
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map: paintTexture(256, 256, (context, fill) => {
      fill(0, 0, 256, 256, '#f2f2f2');
      for (let i = 0; i < 5; i++) {
        const [x, y, radius] = [random() * 256, random() * 256, 40 + random() * 70];
        const light = context.createRadialGradient(x, y, 0, x, y, radius);
        light.addColorStop(0, random() < 0.5 ? '#ffffff55' : '#8a8a8a30');
        light.addColorStop(1, '#ffffff00');
        fill(0, 0, 256, 256, light);
      }
      addGrain(context, roughness, random);
    }),
    color,
    roughness: 0.86,
    side: DoubleSide,
  });
  if (lift) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = material.polygonOffsetUnits = -lift;
  }
  return material;
}

/** Skin of the lamps */
function createSkin(random: Random): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map: paintTexture(128, 64, (context, fill) => {
      fill(0, 0, 128, 64, '#f6ecdd');
      for (let i = 0; i < 26; i++) {
        const [x, y, radius] = [random() * 128, random() * 64, 8 + random() * 22];
        const light = context.createRadialGradient(x, y, 0, x, y, radius);
        light.addColorStop(0, i % 2 ? '#e6cfb03a' : '#ffffff44');
        light.addColorStop(1, '#ffffff00');
        fill(x - radius, y - radius, 2 * radius, 2 * radius, light);
      }
      addGrain(context, 9, random);
    }),
    roughness: 0.55,
    emissive: 0x4a3c2e,
  });
}

/** Grey metal dress of slats */
const paintSlats = (random: Random): Texture =>
  paintTexture(128, 256, (context, fill) => {
    fill(0, 0, 128, 256, '#9ba1a0');
    for (let y = 0; y < 256; y += 32) {
      fill(0, y, 128, 5, '#5f6565');
      fill(0, y + 5, 128, 4, '#c0c6c4');
      fill(0, y + 20, 128, 12, '#8f9594');
    }
    addGrain(context, 10, random);
  });

const GAP_PX = { across: 64, up: 32, width: 30, height: 9 };

/** Long flat bricks, with `hasGaps` every few of them are left out */
const paintClinker = (random: Random, hasGaps = false): Texture =>
  paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#3a3635');
    for (let y = 0; y < 256; y += 8)
      for (let x = -(y % 24) * 3; x < 256; x += 44 + random() * 26) {
        const light = 52 + random() * 34;
        fill(x, y + 1, 42, 6, `rgb(${light | 0},${(light * 0.93) | 0},${(light * 0.92) | 0})`);
      }
    for (let row = 0; hasGaps && row * GAP_PX.up < 256; row++)
      for (let x = (row % 2) * (GAP_PX.across / 2); x < 256; x += GAP_PX.across)
        fill(x, row * GAP_PX.up, GAP_PX.width, GAP_PX.height, '#0d0c0c');
    addGrain(context, 16, random);
  });

export interface LoungeSurfaces {
  floor: MeshStandardMaterial;
  roadway: MeshStandardMaterial;
  furniture: MeshStandardMaterial;
  skin: MeshStandardMaterial;
  slats: MeshStandardMaterial;
  clinker: MeshStandardMaterial;
  /** The same bricks with gaps between them */
  perforatedClinker: MeshStandardMaterial;
  concrete: MeshStandardMaterial;
  flatRoof: MeshStandardMaterial;
}

/** The order of the calls keeps the order of the shared random numbers */
export function createLoungeSurfaces(random: Random, kit: BuildingKit): LoungeSurfaces {
  kit.plasters.get(34, false);
  const floor = createRubber(random, [6, 0xcd3d35]);
  const roadway = createRubber(random, [8, 0xbc8f88]);
  const furniture = createRubber(random, [0, RED, 14]);
  const skin = createSkin(random);
  const slats = createSurface(paintSlats(random), 0xe2e6e4);
  const clinker = createSurface(paintClinker(random));
  const perforatedClinker = createSurface(paintClinker(createRandomFor(BRICK_SEED), true));
  const concrete = createSurface(kit.plasters.get(16, false), 0xb3aea7);
  const flatRoof = createSurface(kit.plasters.get(26, false), 0x8d8c87);
  return { floor, roadway, furniture, skin, slats, clinker, perforatedClinker, concrete, flatRoof };
}
