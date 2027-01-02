import type { Position } from '../../../../shared/geometry';
import type { Size } from '../../../building-kit/shape-builder';
import type { MarketFace } from './market-face';

const LIGHT_STONE = 0xcfc8ad;
const DARK_STONE = 0xb5af96;
/** Middle of the relief, a little beside the middle of the wall */
const MIDDLE = -0.15;

/** Blocks and balls on the relief, measured from its middle */
function reliefTools(face: MarketFace): {
  block: (at: Position, size: Size, color?: number) => void;
  orb: (at: readonly [number, number], size: Size, color?: number, out?: number) => void;
} {
  const { ball, cube } = face.site.tools.shapes;
  return {
    block: ([x, y, out], size, color = LIGHT_STONE) => {
      face.lump(cube, [MIDDLE + x, y, out], size, color);
    },
    orb: ([x, y], size, color = LIGHT_STONE, out = 0.18) => {
      face.lump(ball, [MIDDLE + x, y, out], size, color);
    },
  };
}

function drawFrame(face: MarketFace): void {
  const { block } = reliefTools(face);
  const { cylinder } = face.site.bodies;
  block([0, 11.72, 0.1], [3.85, 2, 0.2], DARK_STONE);
  block([0, 13.55, 0.08], [3.9, 1.9, 0.16], DARK_STONE);
  block([0, 10.12, 0.08], [3.8, 0.62, 0.16], DARK_STONE);
  block([0, 10.68, 0.3], [4.3, 0.16, 0.6]);
  block([0, 10.5, 0.22], [4, 0.24, 0.44]);
  block([0, 12.7, 0.26], [4, 0.18, 0.52]);
  block([0, 12.52, 0.2], [3.8, 0.2, 0.4]);
  for (const x of [-1.78, -0.82, 0.78, 1.75]) {
    face.lump(cylinder, [MIDDLE + x, 11.6, 0.3], [0.2, 1.5, 0.2], LIGHT_STONE);
    block([x, 10.84, 0.3], [0.3, 0.16, 0.3]);
    block([x, 12.38, 0.3], [0.3, 0.16, 0.3]);
  }
}

/** One half of the gable, the saint in his niche and the mourner under the cross */
function drawSide(face: MarketFace, side: number): void {
  const { block, orb } = reliefTools(face);
  const { cone } = face.site.tools.shapes;
  const { ring } = face.site.bodies;
  block([side * 1.96, 13.6, 0.22], [0.2, 1.15, 0.44]);
  block([side * 1.55, 14.1, 0.22], [0.95, 0.2, 0.44]);
  block([side * 1.13, 14.3, 0.22], [0.22, 0.55, 0.44]);
  orb([side * 1.32, 13.3], [0.78, 0.72, 0.24]);
  orb([side * 1.32, 13.8], [0.3, 0.3, 0.24]);
  // Gallus and Otmar in their niches
  orb([side * 1.28, 12.1], [0.72, 0.5, 0.14], DARK_STONE);
  face.lump(cone, [MIDDLE + side * 1.28, 11.4, 0.26], [0.62, 1.25, 0.42], LIGHT_STONE);
  orb([side * 1.28, 11.72], [0.56, 0.6, 0.36]);
  orb([side * 1.28, 12.12], [0.24, 0.3, 0.26], LIGHT_STONE, 0.3);
  face.lump(ring, [MIDDLE + side * 0.55, 11.3, 0.24], [0.5, 0.55, 0.8], LIGHT_STONE);
  face.lump(ring, [MIDDLE + side * 0.5, 11.95, 0.24], [0.42, 0.42, 0.8], LIGHT_STONE);
  // Mary and John
  face.lump(cone, [MIDDLE + side * 0.58, 13.25, 0.24], [0.5, 1, 0.36], LIGHT_STONE);
  orb([side * 0.58, 13.55], [0.4, 0.5, 0.3]);
  orb([side * 0.58, 13.86], [0.2, 0.24, 0.22], LIGHT_STONE, 0.28);
  face.lump(ring, [MIDDLE + side * 1.55, 10.1, 0.16], [0.5, 0.5, 1], LIGHT_STONE);
  face.lump(ring, [MIDDLE + side * 1.05, 10.05, 0.16], [0.44, 0.4, 1], LIGHT_STONE);
  orb([side * 0.34, 10.1], [0.52, 0.52, 0.34]);
  orb([side * 0.34, 10.1], [0.3, 0.34, 0.44], DARK_STONE, 0.24);
}

/** Relief of 1570: crucifixion, coats of arms between two saints, lion heads */
export function drawRelief(face: MarketFace): void {
  const { block, orb } = reliefTools(face);
  drawFrame(face);
  for (const side of [-1, 1]) drawSide(face, side);
  orb([0, 11.35], [0.8, 0.95, 0.3]);
  orb([0, 11.35], [0.56, 0.72, 0.36], DARK_STONE);
  orb([0, 12], [0.42, 0.5, 0.34]);
  block([0, 14.16, 0.22], [1.5, 0.1, 0.1], DARK_STONE);
  block([0, 13.7, 0.2], [0.12, 1.5, 0.1], DARK_STONE);
  face.rod([MIDDLE - 0.66, 14.24, 0.3], [MIDDLE, 14.02, 0.34], 0.055, LIGHT_STONE);
  face.rod([MIDDLE + 0.66, 14.24, 0.3], [MIDDLE, 14.02, 0.34], 0.055, LIGHT_STONE);
  orb([0, 13.78], [0.3, 0.62, 0.22], LIGHT_STONE, 0.32);
  face.rod([MIDDLE, 13.5, 0.34], [MIDDLE, 12.95, 0.34], 0.085, LIGHT_STONE);
  orb([0, 14.2], [0.2, 0.24, 0.22], LIGHT_STONE, 0.36);
  face.lump(face.site.tools.shapes.cone, [MIDDLE, 9.65, 0.16], [0.6, 0.5, 0.3], LIGHT_STONE, [Math.PI]);
}
