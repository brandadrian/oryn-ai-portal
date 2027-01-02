import { readFileSync } from 'node:fs';
import type { Mesh } from 'three';
import { createLoader } from '../../src/world/models/model-library';

/** All corners of a mesh in a model file, as the game reads them: x, y, z and its place in the picture */
export async function cornersOf(
  file: string,
  name: string,
): Promise<{ x: number; y: number; z: number; v: number }[]> {
  const bytes = readFileSync(`public/${file}`);
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene } = await createLoader().parseAsync(data, '');
  const { geometry } = scene.getObjectByName(name) as Mesh;
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  return Array.from({ length: position.count }, (_, i) => ({
    x: position.getX(i),
    y: position.getY(i),
    z: position.getZ(i),
    v: uv.getY(i),
  }));
}
