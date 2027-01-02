import type { Material } from 'three';
import type { AbbeyWork } from './abbey-work';
import type { LocalFrame, LocalPlace } from './local-frame';

/** Light and dark sandstone of St. Laurenzen */
export const LAURENZEN_STONE = 0xc4baa2;
export const LAURENZEN_DARK = 0x8f8776;
export const EDGE = 0xa39b88;
export const RAIL = 0x4a4f4d;

/** Cross flower on the top of a gable, `scale` 1 is about a metre high */
export function drawFinial(
  work: AbbeyWork,
  frame: LocalFrame,
  [along, up, out]: LocalPlace,
  scale = 1,
): void {
  frame.part(
    'part',
    [along, up + 0.45 * scale, out],
    [0.14 * scale, 0.9 * scale, 0.14 * scale],
    LAURENZEN_DARK,
  );
  frame.part(
    'part',
    [along, up + 0.55 * scale, out],
    [0.62 * scale, 0.16 * scale, 0.2 * scale],
    LAURENZEN_DARK,
  );
  frame.part(
    'part',
    [along, up + 0.55 * scale, out],
    [0.2 * scale, 0.16 * scale, 0.62 * scale],
    LAURENZEN_DARK,
  );
  work.sculptor.lump(
    frame,
    [along, up + 0.95 * scale, out],
    [0.16 * scale, 0.2 * scale, 0.16 * scale],
    LAURENZEN_DARK,
  );
}

/** Pinnacle: square shaft from `up`, `height` high and `width` wide, with a pointed top `tip` high */
export function drawPinnacle(
  work: AbbeyWork,
  frame: LocalFrame,
  [along, up, out]: LocalPlace,
  [height, width, tip]: readonly [number, number, number],
): void {
  const { sculptor } = work;
  frame.part('part', [along, up + height / 2, out], [width, height, width], LAURENZEN_STONE);
  const rings = [
    [up + height - 0.1, width * 0.8],
    [up + height + 0.1, width * 0.72],
    [up + height + tip, 0.05],
  ] as const;
  sculptor.rings(frame.at, [along, out], rings, {
    sides: 4,
    roundness: 2,
    color: LAURENZEN_DARK,
    material: sculptor.materials.stone,
    spin: Math.PI / 4,
  });
  frame.part('part', [along, up + height + tip * 0.5, out], [width * 0.8, 0.12, width * 0.8], LAURENZEN_DARK);
  frame.part(
    'part',
    [along, up + height + tip * 0.97, out],
    [width * 0.55, 0.14, width * 0.55],
    LAURENZEN_DARK,
  );
}

export interface GableShape {
  along: number;
  up: number;
  halfWidth: number;
  height: number;
  /** How far the small saddle roof reaches back */
  depth: number;
  roof: Material;
  hasEye?: boolean;
}

/** Pointed gable in front of the roof: white wall, stone edge, small saddle roof behind it */
export function drawOrnamentalGable(work: AbbeyWork, frame: LocalFrame, gable: GableShape): void {
  const { along, up, halfWidth: half, height, depth, roof, hasEye = true } = gable;
  frame.polygon(work.sculptor.materials.plaster, 0xf0eee8, [
    [along - half, up, 0.08],
    [along + half, up, 0.08],
    [along, up + height, 0.08],
  ]);
  const [length, slope] = [Math.hypot(half, height), Math.atan2(height, half)];
  for (const side of [-1, 1]) {
    frame.part(
      'part',
      [along + (side * half) / 2, up + height / 2 + 0.1, -0.05],
      [length + 0.25, 0.26, 0.5],
      0xb0a894,
      -side * slope,
    );
    const [foot, top] = [frame.at(along + side * half, up, 0), frame.at(along, up + height, 0)];
    const [topBack, footBack] = [
      frame.at(along, up + height, -depth),
      frame.at(along + side * half, up, -depth),
    ];
    work.site.batch.triangle(roof, [foot, top, topBack], [0, 0, 0, 0.6, 1, 0.6]);
    work.site.batch.triangle(roof, [foot, topBack, footBack], [0, 0, 1, 0.6, 1, 0]);
  }
  if (hasEye) {
    frame.part('auge', [along, up + height * 0.34, 0.12], [0.62, 0.62, 1], 0x9aa0a4);
    frame.part('augenring', [along, up + height * 0.34, 0.1], [0.68, 0.68, 1.2], LAURENZEN_DARK);
  }
  drawFinial(work, frame, [along, up + height + 0.1, 0]);
}
