import { ExtrudeGeometry, PlaneGeometry, ShapeGeometry, type BufferGeometry, type Material } from 'three';
import type { FacadeMaterials } from './facade-materials';
import { createFlowerBox } from './flower-box';
import {
  createArch,
  createArchHole,
  createBoxes,
  createOrielRoof,
  fitPictureToArch,
  type PartBox,
} from './part-shapes';

export type CatalogPart = readonly [body: BufferGeometry, material: Material];
/** Bodies of the facade kit by name. A place may add its own before it draws. */
export type PartCatalog = Record<StandardPart, CatalogPart> & Record<string, CatalogPart>;

/** A misspelt name would otherwise leave a hole in the city without any message. */
export function partOf(catalog: PartCatalog, kind: string): CatalogPart {
  const part = catalog[kind];
  if (!part) throw new Error(`The building kit has no part "${kind}"`);
  return part;
}

/** `frameFar` and `shutterFar` are simple forms for far houses, `part` throws a shadow and `trim` does not. */
type StandardPart =
  | 'frame'
  | 'sash'
  | 'frameFar'
  | 'shutter'
  | 'shutterFar'
  | 'hood'
  | 'flowerBox'
  | 'bell'
  | 'hip'
  | 'pane'
  | 'curtain'
  | 'part'
  | 'trim'
  | 'arch'
  | 'ring';

const WHITE = 0xffffff;
const SASH_WHITE = 0xfffdf6;
/** Width and height of the opening of `arch` and `ring` */
export const ARCH_M = { width: 1, height: 1.9 } as const;

// prettier-ignore
const FRAME: readonly PartBox[] = [
  [-0.56, 0, 0, 0.12, 1, 0.07, WHITE],
  [0.56, 0, 0, 0.12, 1, 0.07, WHITE],
  [0, 0.535, 0, 1.24, 0.075, 0.09, WHITE],
  [0, -0.54, 0, 1.34, 0.07, 0.17, 0xf3efe6],
];
// prettier-ignore
const SASH: readonly PartBox[] = [
  [0, 0, 0.02, 0.05, 1, 0.02, SASH_WHITE, true],
  [0, 0.2, 0.02, 1, 0.03, 0.02, SASH_WHITE, true],
  [0, -0.16, 0.02, 1, 0.02, 0.02, SASH_WHITE, true],
  [-0.475, 0, 0.02, 0.05, 1, 0.02, SASH_WHITE, true],
  [0.475, 0, 0.02, 0.05, 1, 0.02, SASH_WHITE, true],
  [0, 0.48, 0.02, 1, 0.035, 0.02, SASH_WHITE, true],
  [0, -0.48, 0.02, 1, 0.035, 0.02, SASH_WHITE, true],
];
// prettier-ignore
const FRAME_FAR: readonly PartBox[] = [
  [0, -0.01, -0.02, 1.28, 1.14, 0, WHITE, true],
  [0, 0, 0.008, 0.06, 1, 0, SASH_WHITE, true],
  [0, 0.2, 0.008, 1, 0.04, 0, SASH_WHITE, true],
];
// prettier-ignore
const HOOD: readonly PartBox[] = [
  [0, 0.06, 0, 1.5, 0.07, 0.24, WHITE],
  [0, 0, 0, 1.3, 0.06, 0.13, 0xf0eade],
];
const SHUTTER: readonly PartBox[] = [
  [0, 0, 0, 1, 1, 0.045, WHITE],
  ...Array.from({ length: 7 }, (_, slat): PartBox => [
    0,
    -0.4 + slat * 0.135,
    0.045,
    0.8,
    0.035,
    0.02,
    0xc9c9c9,
    true,
  ]),
];
/** Behind the front, so that a part is placed by the distance of its front from the wall */
const BLOCK: readonly PartBox[] = [[0, 0, -0.5, 1, 1, 1, WHITE]];
// prettier-ignore
const BELL_ROOF = [[1.16, 0], [1.12, 0.1], [0.96, 0.24], [0.8, 0.5], [0.66, 0.75], [0.42, 0.93], [0.12, 1], [0, 1]] as const;
// prettier-ignore
const HIP_ROOF = [[1.3, 0], [1.3, 0.08], [0.5, 0.72], [0.3, 0.8], [0, 1]] as const;

export function createPartCatalog({ painted, plain, pane, curtain }: FacadeMaterials): PartCatalog {
  const catalog: Record<StandardPart, CatalogPart> = {
    frame: [createBoxes(FRAME), painted],
    sash: [createBoxes(SASH), painted],
    frameFar: [createBoxes(FRAME_FAR), painted],
    shutterFar: [createBoxes([[0, 0, 0, 1, 1, 0.02, 0xf0f0f0, true]]), painted],
    hood: [createBoxes(HOOD), painted],
    flowerBox: [createFlowerBox(), painted],
    bell: [createOrielRoof(BELL_ROOF), plain],
    hip: [createOrielRoof(HIP_ROOF), plain],
    pane: [new PlaneGeometry(1, 1), pane],
    curtain: [new PlaneGeometry(1, 1), curtain],
    shutter: [createBoxes(SHUTTER), painted],
    part: [createBoxes(BLOCK), plain],
    trim: [createBoxes(BLOCK), plain],
    arch: [createArchPane(), pane],
    ring: [createArchRing(), plain],
  };
  return catalog;
}

function createArchPane(): BufferGeometry {
  const geometry = new ShapeGeometry(createArch(ARCH_M.width, ARCH_M.height), 10);
  fitPictureToArch(geometry, ARCH_M.width, ARCH_M.height);
  return geometry;
}

function createArchRing(): BufferGeometry {
  const ring = createArch(1.3, 2.2);
  ring.holes.push(createArchHole(ARCH_M.width, ARCH_M.height));
  return new ExtrudeGeometry(ring, { depth: 0.16, bevelEnabled: false, curveSegments: 10 });
}
