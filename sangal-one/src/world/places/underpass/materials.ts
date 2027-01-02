import {
  ClampToEdgeWrapping,
  DoubleSide,
  MeshBasicMaterial,
  type MeshBasicMaterialParameters,
  type Texture,
} from 'three';
import type { UnderpassesContent } from '../../../content/schemas/underpasses';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture } from '../../rendering/canvas-texture';
import { paintShopPictures } from './shop-pictures';
import { SignPictures } from './sign-pictures';

/** The underpass has no real light, brightness comes from the colours of the faces */
export interface UnderpassMaterials {
  shops: MeshBasicMaterial;
  floor: MeshBasicMaterial;
  wall: MeshBasicMaterial;
  roof: MeshBasicMaterial;
  soft: MeshBasicMaterial;
  glass: MeshBasicMaterial;
  plain: MeshBasicMaterial;
  signs: SignPictures;
}

const TILE_PICTURE = 512;

const withPicture = (map: Texture, more: MeshBasicMaterialParameters = {}): MeshBasicMaterial =>
  new MeshBasicMaterial({ map, side: DoubleSide, vertexColors: true, ...more });

/** Floor slabs in shifted rows. */
function paintFloor(random: Random): Texture {
  return paintTexture(TILE_PICTURE, TILE_PICTURE, (context, fill) => {
    for (let row = 0; row < 8; row++)
      for (let column = -1; column < 4; column++) {
        const light = random() * 20;
        const left = (column + (row % 3) / 3) * 128 + (row % 2) * 40;
        // Twice, so that the slabs at the right edge continue on the left
        for (const x of [left, left + TILE_PICTURE]) {
          fill(x, row * 64, 128, 64, `rgb(${178 + light},${166 + light},${148 + light})`);
          fill(x, row * 64, 128, 1.6, '#8d8170');
          fill(x, row * 64, 1.6, 64, '#8d8170');
        }
      }
    for (let i = 0; i < 60; i++)
      fill(random() * TILE_PICTURE, random() * TILE_PICTURE, 20 + random() * 70, 1, '#ffffff18');
    addGrain(context, 16, random);
  });
}

/** Glazed tiles in shifted rows, every one a little different */
function paintWall(random: Random): Texture {
  const [width, height] = [TILE_PICTURE / 4, TILE_PICTURE / 8];
  // Four tones are enough, and more random numbers would change the rest of the city
  const tones = Array.from({ length: 4 }, () => random() * 12);
  return paintTexture(TILE_PICTURE, TILE_PICTURE, (context, fill) => {
    fill(0, 0, TILE_PICTURE, TILE_PICTURE, '#b3aea2');
    for (let row = 0; row < 8; row++)
      for (let column = -1; column < 4; column++) {
        const light = tones[(((column + 4) % 4) * 3 + row * 2 + Math.floor(row / 4)) % 4] ?? 0;
        const left = (column + (row % 2) / 2) * width;
        fill(
          left + 1.5,
          row * height + 1.5,
          width - 3,
          height - 3,
          `rgb(${211 + light},${208 + light},${199 + light})`,
        );
        fill(left + 1.5, row * height + 1.5, width - 3, 2, '#ffffff66');
      }
    addGrain(context, 7, random);
  });
}

/** Bare concrete with the marks of the boards and small holes. */
function paintRoof(random: Random): Texture {
  return paintTexture(TILE_PICTURE, TILE_PICTURE, (context, fill) => {
    fill(0, 0, TILE_PICTURE, TILE_PICTURE, '#c4c0b6');
    for (let i = 0; i < 8; i++) {
      const light = random() * 16;
      fill(i * 64, 0, 64, TILE_PICTURE, `rgb(${186 + light},${182 + light},${172 + light})`);
      fill(i * 64, 0, 1.5, TILE_PICTURE, '#8b877d');
    }
    for (let i = 0; i < 160; i++)
      fill(random() * TILE_PICTURE, random() * TILE_PICTURE, 2 + random() * 3, 2 + random() * 3, '#7f7b7160');
    addGrain(context, 18, random);
  });
}

/** White that fades out: a shadow with a dark colour, a shine with a light one. */
function paintFade(): Texture {
  const texture = paintTexture(8, 64, (context, fill) => {
    const fade = context.createLinearGradient(0, 0, 0, 64);
    fade.addColorStop(0, '#ffffff00');
    fade.addColorStop(1, '#ffffff90');
    context.clearRect(0, 0, 8, 64);
    fill(0, 0, 8, 64, fade);
  });
  texture.wrapT = ClampToEdgeWrapping;
  return texture;
}

/** The pictures take their random numbers in this order. Another order changes the look. */
export function createMaterials(
  content: UnderpassesContent,
  random: Random,
  hasBigPictures: boolean,
): UnderpassMaterials {
  return {
    shops: withPicture(paintShopPictures(content, random, hasBigPictures ? 1 : 0.5)),
    floor: withPicture(paintFloor(random)),
    wall: withPicture(paintWall(random)),
    roof: withPicture(paintRoof(random)),
    soft: withPicture(paintFade(), { transparent: true, depthWrite: false }),
    glass: new MeshBasicMaterial({
      color: 0xbcd6dc,
      transparent: true,
      opacity: 0.3,
      side: DoubleSide,
      depthWrite: false,
    }),
    plain: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
    signs: new SignPictures(content.departures, hasBigPictures ? 1 : 0.5),
  };
}
