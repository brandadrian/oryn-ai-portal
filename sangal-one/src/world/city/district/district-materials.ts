import {
  Color,
  CylinderGeometry,
  DoubleSide,
  IcosahedronGeometry,
  MeshLambertMaterial,
  MeshStandardMaterial,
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
  /** Coloured boxes of the places */
  boxes: Material;
  /** The same for boxes that are joined into one body */
  joinedBoxes: Material;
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

/** The pictures are painted one after the other, each takes the next random numbers. */
export function createDistrictMaterials(
  random: Random,
  plasters: PlasterPictures,
  roofPicture: Texture | null,
): DistrictMaterials {
  const joinedBoxes = createSurface(null);
  joinedBoxes.vertexColors = true;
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
    boxes: createSurface(null),
    joinedBoxes,
  };
}

export const createTreeBodies = (): TreeBodies => ({
  farCrown: new IcosahedronGeometry(1, 1),
  farLeaves: new MeshLambertMaterial({ color: 0xffffff }),
  nearCrown: createCrown(createRandomFor(CROWN_SEED)),
  trunk: new CylinderGeometry(0.5, 0.8, 1, 5),
  bark: new MeshLambertMaterial({ color: BARK_COLOR }),
});

const toColors = (colors: readonly string[]): Color[] => colors.map((color) => new Color(color));
export const ROOF_COLORS = toColors(['#df9c7a', '#c98a6a', '#b77c62', '#d2a184', '#a8705a', '#8b7a70']);
export const FLAT_ROOF_COLORS = toColors(['#8f8d86', '#a3a097', '#7f7f7c', '#8c9382']);
export const COPPER_COLOR = new Color('#6f9a8b');
