import type { Point } from '../../shared/geometry';

const ADDRESS = /^#(-?\d+),(-?\d+)(?:,(-?[\d.]+))?$/;

/** A place in the address of the page such as #-151,-153 or #-151,-153,1.06, to share and to test. */
export function readAddress(hash: string): (Point & { angle?: number }) | null {
  const parts = ADDRESS.exec(hash);
  if (!parts) return null;
  const [, x, z, angle] = parts;
  return { x: Number(x), z: Number(z), ...(angle ? { angle: Number(angle) } : {}) };
}
