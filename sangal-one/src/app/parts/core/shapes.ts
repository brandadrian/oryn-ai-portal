// Bodies and surfaces that the whole city shares, see world/building-kit/common-shapes.ts
import type { BufferGeometry, MeshStandardMaterial } from 'three';
import {
  createClockFace,
  createCommonShapes,
  type CommonShapes,
} from '../../../world/building-kit/common-shapes';
import type { NamedLine } from '../../loop/status-line';
import { parts } from '../parts';

export let shapes: CommonShapes;
/** Round post */
export let slat: BufferGeometry;
export let ball: BufferGeometry;
/** Fruit and vegetables of the shops */
export let produce: MeshStandardMaterial;
export let clock: MeshStandardMaterial;

const awnings = new Map<number, MeshStandardMaterial>();

/** Cloth of the awnings in one colour */
export function awning(color: number): MeshStandardMaterial {
  let cloth = awnings.get(color);
  if (!cloth) {
    cloth = parts.renderer.mat(null, color);
    awnings.set(color, cloth);
  }
  return cloth;
}

/** Outlines that block the way besides the measured houses. No year has any at the moment, traffic.js reads them */
export const blocks: (readonly (readonly [x: number, z: number])[])[] = [];
/** Streets of the old town with their names, filled while they are drawn */
export const roads: NamedLine[] = [];

export function setup(): void {
  produce = parts.renderer.mat(parts.renderer.picture('produce'));
  shapes = createCommonShapes(parts.renderer.cube);
  ({ cylinder: slat, ball } = shapes);
  clock = createClockFace();
}
