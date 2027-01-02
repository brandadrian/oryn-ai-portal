import type { MeshStandardMaterial, Texture } from 'three';
import type { Random } from '../../../shared/random';
import type { PlasterPictures } from '../../building-kit/facade-materials';
import { addGrain, paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

const PX = 512;
const BLOCK_PX = 128;
const STAINS = 26;

/** Ashlar with fine joints and slightly different stones */
function paintMasonry(random: Random, [rows, joint, grain]: [number, string, number]): Texture {
  return paintTexture(PX, PX, (context, fill) => {
    fill(0, 0, PX, PX, '#ececea');
    const rowPx = PX / rows;
    for (let y = 0; y < rows; y++)
      for (let x = -(y % 2) * (BLOCK_PX / 2); x < PX; x += BLOCK_PX) {
        const value = (231 + random() * 16) | 0;
        fill(x, y * rowPx, BLOCK_PX, rowPx, `rgb(${value},${value - 3},${value - 9})`);
        fill(x, y * rowPx, 1.5, rowPx, joint);
      }
    for (let y = 0; y < rows; y++) fill(0, y * rowPx, PX, 1.5, joint);
    for (let stain = 0; stain < STAINS; stain++) {
      const x = random() * PX;
      const y = random() * PX;
      const radius = 40 + random() * 90;
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, '#6f675a14');
      gradient.addColorStop(1, '#6f675a00');
      fill(x - radius, y - radius, 2 * radius, 2 * radius, gradient);
    }
    addGrain(context, grain, random);
  });
}

const BRONZE_STREAKS = ['#4a5a52', '#857a5c', '#3f4640', '#728078'];

const paintBronze = (random: Random): Texture =>
  paintTexture(128, 256, (context, fill) => {
    fill(0, 0, 128, 256, '#837a62');
    for (let streak = 0; streak < 70; streak++)
      fill(random() * 128, 0, 1 + random() * 5, 256, `${BRONZE_STREAKS[streak % 4] ?? ''}66`);
    addGrain(context, 40, random);
  });

const paintShingles = (random: Random): Texture =>
  paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#8a8a8a');
    for (let y = 0; y < 16; y++)
      for (let x = -1; x < 16; x++) {
        const value = (196 + random() * 52) | 0;
        fill(x * 16 + (y % 2) * 8, y * 16, 15, 15, `rgb(${value},${value - 2},${value - 5})`);
      }
    addGrain(context, 30, random);
  });

export interface StoneMaterials {
  ashlar: MeshStandardMaterial;
  trimStone: MeshStandardMaterial;
  postStone: MeshStandardMaterial;
  lead: MeshStandardMaterial;
  bronze: MeshStandardMaterial;
  patina: MeshStandardMaterial;
  remiseWall: MeshStandardMaterial;
  slate: MeshStandardMaterial;
  greyRoof: MeshStandardMaterial;
  flatGrey: MeshStandardMaterial;
  postRoof: MeshStandardMaterial;
}

const ROUGH_GRAIN = 70;

/** Stone, plaster and roofs. The order of the pictures keeps the order of the random numbers. */
export function createStoneMaterials(random: Random, plasters: PlasterPictures): StoneMaterials {
  const ashlar = createSurface(paintMasonry(random, [8, '#8a817066', 18]), 0xc5bcaa);
  const trimStone = createSurface(plasters.get(24), 0xc2b9a6);
  const postStone = createSurface(paintMasonry(random, [8, '#6d655899', 30]), 0x9d9b93);
  // Rough plaster is not used any more, its picture keeps the order of the random numbers
  plasters.get(ROUGH_GRAIN);
  const lead = createSurface(plasters.get(26), 0x5b5751);
  const bronze = createSurface(paintBronze(random));
  const patina = createSurface(plasters.get(30), 0x74827a);
  const remiseWall = createSurface(plasters.get(ROUGH_GRAIN), 0x80776a);
  const shingles = paintShingles(random);
  return {
    ashlar,
    trimStone,
    postStone,
    lead,
    bronze,
    patina,
    remiseWall,
    slate: createSurface(shingles, 0x7e6659),
    greyRoof: createSurface(shingles, 0x857e76),
    flatGrey: createSurface(plasters.get(30), 0x8c8b87),
    postRoof: createSurface(shingles, 0x7f766d),
  };
}
