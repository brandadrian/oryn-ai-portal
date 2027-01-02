import { MarketFace } from './market-face';
import type { MarketSite } from './market-site';

const LIGHT = 0xd8d2bf;
const LATTICE = 0x23282b;
const QUOIN = 0xa6a294;

/** Small barred window in a stone frame: middle, size and width of the frame */
function drawSlot(
  face: MarketFace,
  [along, up]: readonly [number, number],
  [width, height, frame]: readonly [number, number, number],
): void {
  face.part([along, up, 0.06], [width + frame * 2, height + frame * 2, 0.14], LIGHT);
  face.part([along, up, 0.135], [width, height, 1], 0x6c757b, 0, 'pane');
  for (let i = 1; i < 5; i++)
    face.part([along + (i / 5 - 0.5) * width, up, 0.15], [0.04, height, 0.03], LATTICE, 0, 'trim');
  const rows = height > 0.8 ? 4 : 2;
  for (let i = 1; i < rows; i++)
    face.part([along, up + (i / rows - 0.5) * height, 0.15], [width, 0.04, 0.03], LATTICE, 0, 'trim');
}

/** Alternately long and short stones at the corners */
function drawQuoins(
  face: MarketFace,
  [from, step, to]: readonly [number, number, number],
  [short, long]: readonly [number, number],
  [width, long_, height]: readonly [number, number, number],
): void {
  for (let up = from; up < to; up += step)
    for (const side of [-1, 1]) {
      const isOdd = Boolean((up / step) & 1);
      face.part(
        [side * (face.length / 2 - (isOdd ? short : long)), up, 0.03],
        [isOdd ? width : long_, height, 0.1],
        QUOIN,
        0,
        'trim',
      );
    }
}

/** Inner side to the courtyard of the abbey */
export function drawInnerSide(site: MarketSite): void {
  const face = new MarketFace(site, [143.82, 94.28, 136.92, 105.95], 2.1, 'karl');
  for (const up of [11.2, 8.1])
    for (const along of [-4.9, -1.3, 2.1, 5.2]) drawSlot(face, [along, up], [1.15, 1.25, 0.3]);
  for (const along of [-3.1, 0.55, 3.7]) drawSlot(face, [along, 5.45], [1.15, 1.25, 0.3]);
  for (const along of [-4, 4.4]) drawSlot(face, [along, 0.95], [1, 0.35, 0.28]);
  face.lump(site.arches.ring([1.68, 2.5, 4.15], 0.5, 0.16), [0.08, 0, 0.02], [1, 1, 1], 0xb9b9a8);
  face.part([0, 12.75, 0.16], [face.length, 0.42, 0.4], 0xcbc4ae);
  drawQuoins(face, [0.3, 0.62, 12.4], [0.3, 0.42], [0.6, 0.84, 0.56]);
}

/** Outer side to the Moosbruggstrasse; the relief is drawn on it afterwards */
export function drawOuterSide(site: MarketSite): MarketFace {
  const face = new MarketFace(site, [148.77, 113.35, 155.95, 101.57], 0, 'karl');
  for (const along of [-4.2, 3.9]) {
    drawSlot(face, [along, 13.6], [1.15, 0.36, 0.42]);
    drawSlot(face, [along, 11.3], [1.15, 0.36, 0.42]);
  }
  for (const along of [-4.6, -1.75, 1.25, 4.1]) drawSlot(face, [along, 8.75], [1.15, 0.36, 0.42]);
  drawSlot(face, [4.3, 3.4], [1.15, 0.4, 0.42]);
  face.lump(site.arches.ring([1.68, 4.5, 6.25], 0.62, 0.2), [0.02, -0.5, 0.02], [1, 1, 1], 0xa9ac9c);
  for (let i = -5; i < 6; i++) {
    const angle = i * 0.27;
    const radius = 2.4;
    face.part(
      [0.02 + radius * Math.sin(angle), 4.1 + radius * Math.cos(angle) * 1.05, 0.06],
      [0.5, 0.5, 0.12],
      i % 2 ? 0xb4b7a8 : 0x9a9d8e,
      -angle,
      'trim',
    );
  }
  face.part([0, 14.45, 0.16], [face.length, 0.5, 0.44], 0xcfc59f);
  drawQuoins(face, [0.4, 0.66, 14.1], [0.34, 0.5], [0.68, 1, 0.6]);
  for (const along of [-4.7, 4.1]) {
    face.lump(site.bodies.ring, [along, 6.3, 0.1], [0.95, 0.95, 0.9], LIGHT);
    face.lump(site.tools.shapes.ball, [along, 6.3, 0.08], [0.5, 0.55, 0.3], 0xb5af96);
  }
  return face;
}
