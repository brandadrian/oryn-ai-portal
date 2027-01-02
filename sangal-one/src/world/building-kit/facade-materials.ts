import { MeshStandardMaterial, type Texture } from 'three';
import type { Random } from '../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';
import { paintShopWindow, SHOP_WINDOW_KINDS } from './shop-window-pictures';

/** Colours of plastered walls. Which house gets which one depends on its number, so the order stays. */
const PLASTER_COLORS = [
  0xe9dcc0, 0xf1e9d8, 0xdcc9a6, 0xd8a98b, 0xe6c58d, 0xbccabd, 0xe3c3ae, 0xf3efe4, 0xc9d3d6, 0xcfb795,
  0xe9d3a8, 0xb9b3a5, 0xdfb7a0, 0xa9bcc4,
];
const PICTURE_PX = 256;
const SPOTS = 70;

/** Walls of one kind share two pictures. That saves memory and nobody sees the repetition. */
export class PlasterPictures {
  readonly #random: Random;
  readonly #pairs = new Map<string, { uses: number; pictures: (Texture | undefined)[] }>();

  constructor(random: Random) {
    this.#random = random;
  }

  /** A higher `grain` is rougher. With `hasJoints` the wall is made of large stones. */
  get(grain: number, hasJoints = false): Texture {
    const key = `${grain}|${hasJoints}`;
    const pair = this.#pairs.get(key) ?? { uses: 0, pictures: [] };
    this.#pairs.set(key, pair);
    pair.uses++;
    const index = pair.uses % 2;
    return (pair.pictures[index] ??= this.#paint(grain, hasJoints));
  }

  #paint(grain: number, hasJoints: boolean): Texture {
    const random = this.#random;
    const texture = paintTexture(PICTURE_PX, PICTURE_PX, (context, fill) => {
      fill(0, 0, PICTURE_PX, PICTURE_PX, '#f4f4f4');
      for (let i = 0; i < SPOTS; i++) paintSpot(context, fill, random);
      if (hasJoints) paintJoints(fill);
      addGrain(context, grain, random);
    });
    texture.userData.isPlaster = true;
    return texture;
  }
}

/** Walls with such a picture can be joined into one mesh. */
export const isPlaster = (texture: Texture): boolean => texture.userData.isPlaster === true;

function paintSpot(context: Context, fill: Fill, random: Random): void {
  const x = random() * PICTURE_PX;
  const y = random() * PICTURE_PX;
  const radius = 18 + random() * 50;
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, random() < 0.5 ? '#ffffff30' : '#9a938818');
  gradient.addColorStop(1, '#ffffff00');
  fill(x - radius, y - radius, 2 * radius, 2 * radius, gradient);
}

function paintJoints(fill: Fill): void {
  for (let row = 0; row < 4; row++) {
    fill(0, row * 64, PICTURE_PX, 2, '#8d867a66');
    for (let i = 0; i < 3; i++) fill((i * 86 + (row % 2) * 43) % PICTURE_PX, row * 64, 2, 64, '#8d867a55');
  }
}

function paintGlass(context: Context, fill: Fill, hasCurtain: boolean): void {
  const gradient = context.createLinearGradient(0, 0, 26, 128);
  gradient.addColorStop(0, '#8fa6b5');
  gradient.addColorStop(0.34, '#4d5f6c');
  gradient.addColorStop(0.36, '#33424d');
  gradient.addColorStop(1, '#1d262d');
  fill(0, 0, 64, 128, gradient);
  if (!hasCurtain) return;
  fill(0, 0, 15, 128, '#d9d4c7aa');
  fill(49, 0, 15, 128, '#d9d4c7aa');
  fill(0, 0, 64, 17, '#d9d4c788');
}

const createGlass = (hasCurtain: boolean, roughness: number) =>
  new MeshStandardMaterial({
    map: paintTexture(64, 128, (context, fill) => {
      paintGlass(context, fill, hasCurtain);
    }),
    roughness,
  });

function createShopWindow(kind: number, random: Random): MeshStandardMaterial {
  const material = createPlacedSurface(
    paintTexture(PICTURE_PX, PICTURE_PX, (context, fill) => {
      paintShopWindow({ context, fill, random }, kind);
    }),
  );
  material.roughness = 0.35;
  return material;
}

/** Walls, glass and painted parts that all facades share */
export interface FacadeMaterials {
  /** One per wall colour */
  plaster: readonly MeshStandardMaterial[];
  stoneWall: MeshStandardMaterial;
  churchWall: MeshStandardMaterial;
  whiteWall: MeshStandardMaterial;
  pane: MeshStandardMaterial;
  curtain: MeshStandardMaterial;
  /** Window displays: 0 shelves, 1 clothes, 2 bakery, 3 café, 4 gifts, 5 salon */
  shopWindows: readonly MeshStandardMaterial[];
  /** For bodies with a colour per corner */
  painted: MeshStandardMaterial;
  /** For bodies with one colour per copy */
  plain: MeshStandardMaterial;
}

/** The order of the pictures is fixed, because they share one sequence of random numbers. */
export function createFacadeMaterials(random: Random, pictures: PlasterPictures): FacadeMaterials {
  return {
    plaster: PLASTER_COLORS.map((color) => createPlacedSurface(pictures.get(16), color)),
    stoneWall: createPlacedSurface(pictures.get(20, true), 0xd6c9af),
    churchWall: createPlacedSurface(pictures.get(18, true), 0xe2d6bd),
    whiteWall: createPlacedSurface(pictures.get(12), 0xf4f0e6),
    pane: createGlass(false, 0.28),
    curtain: createGlass(true, 0.35),
    shopWindows: Array.from({ length: SHOP_WINDOW_KINDS }, (_, kind) => createShopWindow(kind, random)),
    painted: new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    plain: new MeshStandardMaterial({ roughness: 0.85 }),
  };
}
