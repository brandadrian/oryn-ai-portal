import type { PhotoFront } from './photo-front';

export interface OrielWindows {
  /** Middle of the tower on the ground */
  x: number;
  z: number;
  radius: number;
  /** Height of a pixel row of the photo */
  height: (row: number) => number;
  /** Top and bottom pixel rows of the window rows */
  rows: [number, number][];
  angles: number[];
  width: number;
  color: number;
}

/** Windows around a round oriel */
export function drawOrielWindows(front: PhotoFront, oriel: OrielWindows): void {
  const { x, z, radius, height, angles, width, color } = oriel;
  for (const [top, bottom] of oriel.rows)
    for (const angle of angles) {
      const rise = height(top) - height(bottom);
      const turn = front.face.turn + angle;
      for (const kind of ['pane', 'frame', 'frameFar', 'sash']) {
        const tint = kind === 'pane' ? 0xdfe6ea : kind === 'sash' ? 0xffffff : color;
        front.kit.site.batch.part(
          kind,
          [
            x + (radius + 0.03) * Math.sin(turn),
            (height(top) + height(bottom)) / 2,
            z + (radius + 0.03) * Math.cos(turn),
          ],
          [width, rise, 1],
          [turn, 0],
          tint,
        );
      }
    }
}
