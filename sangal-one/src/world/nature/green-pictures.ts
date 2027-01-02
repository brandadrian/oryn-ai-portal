// Reads from painted ground where grass grows
import { readGreenMap, type GreenMap } from '../../domain/nature/green-map';
import type { Bounds } from '../../domain/city/ring';
import { releaseCanvas } from '../rendering/canvas-memory';

const partsOf = (color: string): [number, number, number] => {
  const part = (start: number) => Number.parseInt(color.slice(start, start + 2), 16);
  return [part(1), part(3), part(5)];
};

/** Reads the picture and gives its memory back. `open` is the colour of open land, such as #426d1e. */
export function readGreen(
  canvas: HTMLCanvasElement,
  place: Pick<GreenMap, 'x0' | 'z0' | 'scale'>,
  open?: string,
): GreenMap {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser does not offer a canvas to read from');
  const { width, height } = canvas;
  const map = readGreenMap(
    context.getImageData(0, 0, width, height).data,
    width,
    place,
    open ? partsOf(open) : undefined,
  );
  releaseCanvas(canvas);
  return map;
}

/** A flat part of the old town: corners x, y, z of its triangles, and whether it is a meadow */
export interface FlatPart {
  positions: ArrayLike<number>;
  isMeadow: boolean;
}

const SCALE = 2;

/** Paints the meadows of the old town and then everything that lies on them. */
export function paintOldTownGreen(parts: readonly FlatPart[], area: Bounds): GreenMap {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((area.maxX - area.minX) * SCALE);
  canvas.height = Math.ceil((area.maxZ - area.minZ) * SCALE);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser does not offer a canvas to paint on');
  context.setTransform(SCALE, 0, 0, SCALE, -area.minX * SCALE, -area.minZ * SCALE);
  const inOrder = [...parts.filter(({ isMeadow }) => isMeadow), ...parts.filter(({ isMeadow }) => !isMeadow)];
  for (const { positions, isMeadow } of inOrder) {
    context.fillStyle = context.strokeStyle = isMeadow ? '#00ff00' : '#000000';
    context.lineWidth = 0.2;
    context.beginPath();
    for (let i = 0; i < positions.length; i += 9) {
      context.moveTo(positions[i] ?? 0, positions[i + 2] ?? 0);
      context.lineTo(positions[i + 3] ?? 0, positions[i + 5] ?? 0);
      context.lineTo(positions[i + 6] ?? 0, positions[i + 8] ?? 0);
      context.closePath();
    }
    context.fill();
    // Closes the thin gaps between the triangles
    context.stroke();
  }
  return readGreen(canvas, { x0: area.minX, z0: area.minZ, scale: SCALE });
}
