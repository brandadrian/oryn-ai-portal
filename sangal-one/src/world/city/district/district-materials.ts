import {
  Color,
  CylinderGeometry,
  DoubleSide,
  IcosahedronGeometry,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { createRandomFor, type Random } from '../../../shared/random';
import type { PlasterPictures } from '../../building-kit/facade-materials';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { createCrown } from '../tree-crown';
import { BARK_COLOR } from '../trees';

const CROWN_SEED = 78;

/** Materials and bodies that all tiles share */
export interface DistrictMaterials {
  /** Walls with painted windows, for houses far away */
  farWall: Material;
  /** Plain walls, their windows come from the building kit */
  nearWall: Material;
  roofTiles: Material;
  flatRoof: Material;
  /** Walls with wooden shingles */
  shingles: Material;
  /** Stone blocks for garages and walls that hold up a slope */
  masonry: Material;
  /** Coloured boxes of the places */
  boxes: Material;
}

export interface TreeBodies {
  farCrown: BufferGeometry;
  farLeaves: Material;
  nearCrown: BufferGeometry;
  trunk: BufferGeometry;
  bark: Material;
}

/** Every corner has its own colour. */
const createColored = (map: Texture | null): MeshStandardMaterial =>
  new MeshStandardMaterial({ map, vertexColors: true, side: DoubleSide, roughness: 0.9 });

function paintWindow(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#fff');
  addGrain(context, 10, random);
  fill(80, 66, 96, 128, '#c8c2b4');
  fill(88, 74, 80, 112, '#3c4a55');
  fill(88, 74, 80, 34, '#7d909c');
  fill(125, 74, 6, 112, '#eee9dc');
  fill(88, 108, 80, 5, '#eee9dc');
  fill(74, 194, 108, 8, '#d8d2c4');
}

function paintShingles(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 128, 128, '#b4b4b4');
  for (let row = 0; row < 8; row++)
    for (let column = -1; column < 9; column++) {
      const tone = Math.trunc(178 + random() * 62);
      const [left, top] = [column * 16 + (row % 2) * 8, row * 16];
      context.fillStyle = `rgb(${tone},${tone},${tone})`;
      context.fillRect(left, top, 15, 11);
      context.beginPath();
      context.arc(left + 7.5, top + 11, 7.5, 0, Math.PI);
      context.fill();
      fill(left, top + 13, 15, 3, '#0003');
    }
  addGrain(context, 16, random);
}

/** Seed of its own, so that the pictures painted after it stay the same */
const MASONRY_SEED = 79;

function paintMasonry(context: Context, fill: Fill, random: Random): void {
  fill(0, 0, 256, 256, '#8c877d');
  for (let row = 0; row < 8; row++)
    for (let left = -random() * 60; left < 256;) {
      const width = 36 + random() * 40;
      const tone = Math.trunc(170 + random() * 60);
      fill(left + 1.5, row * 32 + 1.5, width - 3, 29, `rgb(${tone},${tone - 3},${tone - 10})`);
      fill(left + 1.5, row * 32 + 26, width - 3, 4.5, '#0000001c');
      left += width;
    }
  addGrain(context, 34, random);
}

/** The pictures are painted one after the other, each takes the next random numbers. */
export function createDistrictMaterials(
  random: Random,
  plasters: PlasterPictures,
  roofPicture: Texture | null,
): DistrictMaterials {
  return {
    farWall: createColored(
      paintTexture(256, 256, (context, fill) => {
        paintWindow(context, fill, random);
      }),
    ),
    nearWall: createColored(plasters.get(16, false)),
    roofTiles: createColored(roofPicture),
    flatRoof: createColored(plasters.get(28, false)),
    shingles: createColored(
      paintTexture(128, 128, (context, fill) => {
        paintShingles(context, fill, random);
      }),
    ),
    masonry: createColored(
      paintTexture(256, 256, (context, fill) => {
        paintMasonry(context, fill, createRandomFor(MASONRY_SEED));
      }),
    ),
    boxes: createSurface(null),
  };
}

/** Makes the simple crowns as dark as those with leaves */
const FAR_LEAVES_COLOR = 0xb4c6a0;

/** An uneven ball with soft light, so that a tree far away has no hard facets */
function createFarCrown(): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 1);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    // The same corner of two triangles has to move in the same way
    const bump = 1 + 0.16 * Math.sin(point.x * 7.3 + point.y * 3.1) * Math.cos(point.z * 5.7);
    normal.setXYZ(i, point.x, point.y + 0.25, point.z);
    position.setXYZ(i, point.x * bump, point.y * bump, point.z * bump);
  }
  return geometry;
}

export const createTreeBodies = (): TreeBodies => ({
  farCrown: createFarCrown(),
  farLeaves: new MeshLambertMaterial({ color: FAR_LEAVES_COLOR }),
  nearCrown: createCrown(createRandomFor(CROWN_SEED)),
  trunk: new CylinderGeometry(0.5, 0.8, 1, 5),
  bark: new MeshLambertMaterial({ color: BARK_COLOR }),
});

const toColors = (colors: readonly string[]): Color[] => colors.map((color) => new Color(color));
export const ROOF_COLORS = toColors(['#df9c7a', '#c98a6a', '#b77c62', '#d2a184', '#a8705a', '#8b7a70']);
export const FLAT_ROOF_COLORS = toColors(['#8f8d86', '#a3a097', '#7f7f7c', '#8c9382']);
export const COPPER_COLOR = new Color('#6f9a8b');
