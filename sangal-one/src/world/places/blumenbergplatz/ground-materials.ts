import type { MeshStandardMaterial, Texture } from 'three';
import type { Random } from '../../../shared/random';
import type { SurfaceMaterials } from '../../rendering/surface-materials';
import { addGrain, paintTexture, type Context } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

/** Materials on the ground, each a little higher than the former so that nothing flickers */
export interface GroundMaterials {
  asphalt: MeshStandardMaterial;
  patch: MeshStandardMaterial;
  sidewalk: MeshStandardMaterial;
  concrete: MeshStandardMaterial;
  kerb: MeshStandardMaterial;
  white: MeshStandardMaterial;
  yellow: MeshStandardMaterial;
  blue: MeshStandardMaterial;
  /** Painted words such as BUS, a bicycle and 30 side by side */
  words: MeshStandardMaterial;
  grass: MeshStandardMaterial;
}

const PICTURE_PX = 256;
const CRACKS = 5;
const CRACK_STEPS = 6;
const WORDS_ALPHA = 0.4;

/** Marks the material as ground and moves it towards the camera by `offset` */
function asGround(material: MeshStandardMaterial, offset: number): MeshStandardMaterial {
  material.userData = { ground: true };
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = offset;
  return material;
}

/** Surface with grain and a few dark cracks */
const paintGrainy = (ground: string, strength: number, random: Random): Texture =>
  paintTexture(PICTURE_PX, PICTURE_PX, (context, fill) => {
    fill(0, 0, PICTURE_PX, PICTURE_PX, ground);
    addGrain(context, strength, random);
    for (let i = 0; i < CRACKS; i++) {
      context.strokeStyle = '#00000012';
      context.lineWidth = 1 + random() * 2;
      context.beginPath();
      let [x, y] = [random() * PICTURE_PX, random() * PICTURE_PX];
      context.moveTo(x, y);
      for (let j = 0; j < CRACK_STEPS; j++)
        context.lineTo((x += random() * 60 - 30), (y += random() * 60 - 30));
      context.stroke();
    }
  });

/** The order of the pictures keeps the order of the shared random numbers. */
export function createGroundMaterials(random: Random): Omit<GroundMaterials, 'words' | 'grass'> {
  const asphalt = asGround(createSurface(paintGrainy('#85868a', 26, random), 0xb4b4b5), -5);
  const patch = asGround(createSurface(asphalt.map, 0x8f9093), -6);
  const sidewalk = asGround(createSurface(paintGrainy('#a3a29d', 30, random), 0xcfcdc8), -7);
  const concrete = asGround(createSurface(paintGrainy('#b9b7b0', 18, random), 0xdad8d0), -7);
  const kerb = asGround(createSurface(null, 0xc9c7c0), -8);
  const white = asGround(createSurface(null, 0xf1f1ec), -9);
  const yellow = asGround(createSurface(null, 0xe9c33a), -9);
  const blue = asGround(createSurface(null, 0x4a6fae), -9);
  // Sandstone is painted but not used, the picture keeps the order of the random numbers
  asGround(createSurface(paintGrainy('#b7a892', 18, random), 0xd6c9b6), -8);
  asphalt.roughness = 0.95;
  sidewalk.roughness = 0.94;
  return { asphalt, patch, sidewalk, concrete, kerb, white, yellow, blue };
}

function paintBicycle(context: Context): void {
  context.strokeStyle = '#e9c33a';
  context.lineWidth = 7;
  for (const x of [256, 330]) {
    context.beginPath();
    context.arc(x, 84, 25, 0, 7);
    context.stroke();
  }
  context.beginPath();
  context.moveTo(256, 84);
  context.lineTo(276, 44);
  context.lineTo(318, 44);
  context.lineTo(290, 84);
  context.lineTo(256, 84);
  context.moveTo(290, 84);
  context.lineTo(270, 34);
  context.moveTo(330, 84);
  context.lineTo(314, 30);
  context.lineTo(328, 30);
  context.stroke();
}

/** Part of the picture of the words by name */
export const WORD_AREAS = { bus: [0, 0.43], velo: [0.43, 0.72], dreissig: [0.72, 1] } as const;

export function createWords(): MeshStandardMaterial {
  const words = asGround(
    createSurface(
      paintTexture(512, 128, (context) => {
        context.clearRect(0, 0, 512, 128);
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = '#e9c33a';
        context.font = 'bold 104px Arial';
        context.fillText('BUS', 110, 68, 200);
        paintBicycle(context);
        context.fillStyle = '#f1f1ec';
        context.font = 'bold 100px Arial';
        context.fillText('30', 440, 68);
      }),
    ),
    -9,
  );
  words.alphaTest = WORDS_ALPHA;
  return words;
}

/** Meadow in the colour of the parks */
export function createGrass({ grass }: SurfaceMaterials): MeshStandardMaterial {
  const material = createSurface(grass.map);
  material.color.copy(grass.color);
  return asGround(material, -6);
}
