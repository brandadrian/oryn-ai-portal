import {
  BoxGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  type BufferGeometry,
  type MeshStandardMaterial,
} from 'three';
import { paintTexture } from '../rendering/canvas-texture';
import { createSurface } from '../rendering/materials';

/** Simple bodies for CityBatch.box(), all one metre wide and high */
export interface CommonShapes {
  cube: BufferGeometry;
  /** Round post, also for discs */
  cylinder: BufferGeometry;
  ball: BufferGeometry;
  /** Narrow at the top, for lampshades and trees */
  cone: BufferGeometry;
  /** Leaves and flowers */
  leaf: BufferGeometry;
}

export const createCommonShapes = (cube: BufferGeometry = new BoxGeometry()): CommonShapes => ({
  cube,
  cylinder: new CylinderGeometry(0.5, 0.5, 1, 10),
  leaf: new IcosahedronGeometry(0.5, 0),
  ball: new SphereGeometry(0.5, 12, 8),
  cone: new CylinderGeometry(0.03, 0.5, 1, 8),
});

/** Face of a church clock with golden hands. */
export function createClockFace(): MeshStandardMaterial {
  return createSurface(
    paintTexture(256, 256, (context, fill) => {
      context.translate(128, 128);
      context.fillStyle = '#322d27';
      context.beginPath();
      context.arc(0, 0, 128, 0, 7);
      context.fill();
      for (let hour = 0; hour < 12; hour++) {
        context.rotate(Math.PI / 6);
        fill(-5, -123, 10, 31, '#ffe790');
      }
      context.rotate(0.9);
      fill(-4, -97, 8, 103, '#fff');
      context.rotate(-2);
      fill(-5, -65, 10, 70, '#fff');
    }),
  );
}
