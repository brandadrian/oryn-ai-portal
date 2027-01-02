import { BufferAttribute, Color, type BufferGeometry } from 'three';
import type { Position } from '../../../shared/geometry';
import type { SkinLook } from './looks';

/** Half width and half height of the head in metres. */
const HALF_WIDTH = 0.112;
const HALF_HEIGHT = 0.152;

/** Moves every corner of a ball and paints it. The corner comes in with values from -1 to 1. */
function sculpt(
  ball: BufferGeometry,
  form: (corner: Position, paint: Color, index: number) => Position,
): BufferGeometry {
  const corners = ball.attributes.position;
  if (!corners) throw new Error('The ball has no corners');
  const colors = new Float32Array(corners.count * 3);
  const paint = new Color();
  for (let i = 0; i < corners.count; i++) {
    const corner: Position = [corners.getX(i) * 2, corners.getY(i) * 2, corners.getZ(i) * 2];
    corners.setXYZ(i, ...form(corner, paint, i));
    paint.toArray(colors, i * 3);
  }
  ball.setAttribute('color', new BufferAttribute(colors, 3));
  ball.computeVertexNormals();
  return ball;
}

/** Head with jaw, cheeks and forehead, with flushed cheeks and the shadow of a beard. */
export function createSkull(ball: BufferGeometry, look: SkinLook): BufferGeometry {
  const skin = new Color(look.skin);
  const red = new Color(look.flush);
  const beard = new Color(look.beard);
  return sculpt(ball, ([x, y, z], paint) => {
    const low = Math.max(0, -y);
    const front = Math.max(0, z);
    const width = HALF_WIDTH * (1 + look.cheek * low * (1 - low) * 2.2 - 0.12 * Math.max(0, y));
    const depth = 0.125 * (z > 0 ? 0.94 + 0.1 * low : 1.06);
    const flush = Math.max(0, 1 - Math.hypot(Math.abs(x) - 0.5, y + 0.12) * 2.6) * front * 0.55;
    const shade = y < -0.3 && z > -0.35 ? Math.min(1, (-0.3 - y) * 3.5) * look.shade : 0;
    paint.copy(skin).lerp(red, flush).lerp(beard, shade);
    return [x * width * (1 + look.jaw * low * low * 0.9), y * HALF_HEIGHT, z * depth + front * low * 0.012];
  });
}

export interface HairLook {
  color: number;
  /** Colour at the temples. */
  grey: number;
  /** Height of the hairline at a place of the head, -1 to 1. */
  line: (x: number, z: number) => number;
  thickness: number;
}

/** Shell of hair: larger than the head above the hairline, hidden inside the head below it. */
export function createHairShell(ball: BufferGeometry, look: HairLook): BufferGeometry {
  const dark = new Color(look.color);
  const grey = new Color(look.grey);
  return sculpt(ball, ([x, y, z], paint, index) => {
    const visible = Math.max(0, Math.min(1, (y - look.line(x, z)) * 7 + 0.5));
    const size = 0.84 + (0.16 + look.thickness) * visible;
    const isTemple = Math.abs(x) > 0.75 && y < 0.25;
    paint.copy(dark).lerp(grey, isTemple ? 0.55 : (0.08 * ((index * 7) % 5)) / 2);
    return [x * HALF_WIDTH * size, y * HALF_HEIGHT * size, z * 0.13 * size];
  });
}
