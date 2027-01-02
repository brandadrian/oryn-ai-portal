import type { PhotoFront } from './photo-front';

export interface ArchLook {
  /** Half width in metres */
  half: number;
  color: number;
  /** Width and depth of the frame */
  frame?: [number, number];
  /** Width and depth of the middle bar */
  bar?: [number, number];
}

/** Arched window with a middle bar, between the pixel rows of its top and foot */
export function drawNarrowArch(
  front: PhotoFront,
  column: number,
  [top, bottom]: readonly [number, number],
  { half, color, frame = [0.17, 0.14], bar = [0.06, 0.05] }: ArchLook,
): void {
  const height = front.up(top) - front.up(bottom);
  const { arches, glass } = front.kit.site;
  const along = front.across(column);
  const up = front.up(bottom);
  front.sheet(arches.pane([half, height - half, height]), glass.arch, [along, up, 0.05]);
  front.lump(arches.ring([half, height - half, height], ...frame), [along, up, 0.02], [1, 1, 1], color);
  front.part([along, up + height / 2, 0.07], [bar[0], height, bar[1]], 0xf2f0ea);
}
